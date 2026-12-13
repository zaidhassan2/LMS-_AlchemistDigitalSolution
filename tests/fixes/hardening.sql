-- ============================================================================
-- SECURITY HARDENING (appended after the base schema)
-- Fixes found in the QA audit, including:
--   1. Students could SELECT quiz_questions.correct_index via PostgREST.
--   2. Students could INSERT quiz_attempts with arbitrary score/passed.
--   3. Students could UPDATE their own graded submission (score/feedback/status).
--   4. Students could INSERT lesson_progress for unenrolled/draft lessons.
--   5. Any authenticated user could read every profile (email/phone PII).
--   6. Cross-tenant certificate, quiz-attempt, assignment, quiz-question and
--      announcement reads/writes were not consistently scoped.
--   7. Private Storage buckets allowed direct instructor reads.
-- All writes that carry trust-sensitive columns now go through the service
-- role in the API; authenticated clients may only read/write what RLS allows.
-- ============================================================================

-- 1. Quiz answer keys: never expose correct_index to anon/authenticated.
revoke all on public.quiz_questions from anon, authenticated;
grant select (id, assignment_id, question, options, marks, position, created_at)
  on public.quiz_questions to authenticated;

-- 2. Quiz attempts: server-scored only. No client inserts/updates/deletes.
revoke insert, update, delete on public.quiz_attempts from anon, authenticated;

-- 3. Submissions: server-written only. Students upload through the API, which
--    sets is_late/submitted_at/score/status itself; no client trust.
revoke insert, update, delete on public.submissions from anon, authenticated;

-- 4. Progress rows must point at a published lesson of a published course the
--    student is actually enrolled in.
create or replace function public.can_complete_lesson(p_lesson uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = p_lesson
      and l.status = 'published'
      and c.status = 'published'
      and public.is_enrolled_in_course(l.course_id)
  );
$$;

drop policy if exists lesson_progress_student_write on public.lesson_progress;
create policy lesson_progress_student_write on public.lesson_progress for all to authenticated
  using (
    student_id = auth.uid()
    and public.current_role() = 'student'
    and public.can_complete_lesson(lesson_id)
  )
  with check (
    student_id = auth.uid()
    and public.current_role() = 'student'
    and public.can_complete_lesson(lesson_id)
  );

-- 5. Profiles: students see self + instructors of their batches/courses + admins;
--    instructors see self + their students + admins; admins see everyone.
create or replace function public.can_view_profile(p_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select case public.current_role()
    when 'admin' then true
    when 'student' then
      p_id = auth.uid()
      or exists (select 1 from public.profiles p where p.id = p_id and p.role = 'admin')
      or exists (
        select 1 from public.enrollments e
        join public.batches b on b.id = e.batch_id
        where e.student_id = auth.uid() and b.instructor_id = p_id)
      or exists (
        select 1 from public.enrollments e
        join public.courses c on c.id = e.course_id
        where e.student_id = auth.uid() and (c.instructor_id = p_id or c.created_by = p_id))
    when 'instructor' then
      p_id = auth.uid()
      or exists (select 1 from public.profiles p where p.id = p_id and p.role = 'admin')
      or exists (
        select 1 from public.enrollments e
        join public.batches b on b.id = e.batch_id
        where b.instructor_id = auth.uid() and e.student_id = p_id)
      or exists (
        select 1 from public.enrollments e
        join public.courses c on c.id = e.course_id
        where (c.instructor_id = auth.uid() or c.created_by = auth.uid()) and e.student_id = p_id)
    else false
  end;
$$;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.can_view_profile(id));

-- 6. Atomic payment recording (fixes lost updates under concurrency) and
--    rejects overpayment. API calls this RPC; only admins may execute.
create or replace function public.record_payment(p_payment uuid, p_amount int)
returns public.payments
language plpgsql security definer set search_path = public as $$
declare
  v public.payments;
begin
  if not public.is_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be greater than zero' using errcode = '22023';
  end if;
  select * into v from public.payments where id = p_payment for update;
  if not found then
    raise exception 'Payment not found' using errcode = 'P0002';
  end if;
  if p_amount > v.due_pkr then
    raise exception 'Amount exceeds the outstanding balance' using errcode = '22023';
  end if;
  update public.payments
     set paid_pkr = paid_pkr + p_amount,
         due_pkr  = due_pkr - p_amount,
         paid_at  = now(),
         status   = (case when due_pkr - p_amount = 0 then 'paid' else 'installment_plan' end)::payment_status
   where id = p_payment
   returning * into v;
  return v;
end $$;

revoke all on function public.record_payment(uuid, int) from public, anon;
grant execute on function public.record_payment(uuid, int) to authenticated;

-- 7. Analytics RPCs are service-role only. Previously ANY authenticated user
--    could call analytics_admin() / analytics_instructor(any_uid) directly via
--    PostgREST and read dues + recent private message bodies.
revoke execute on function public.analytics_admin() from public, anon, authenticated;
revoke execute on function public.analytics_instructor(uuid) from public, anon, authenticated;
revoke execute on function public.course_completion_pct(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.required_assignments_passed(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.next_certificate_id() from public, anon, authenticated;

-- 8. Quiz attempt limit is enforced atomically. The previous Node-side
--    count-then-insert allowed >3 attempts when requests ran in parallel.
create or replace function public.record_quiz_attempt(
  p_assignment uuid,
  p_student uuid,
  p_answers jsonb,
  p_score int,
  p_passed boolean
) returns public.quiz_attempts
language plpgsql security definer set search_path = public as $$
declare
  v public.quiz_attempts;
  n int;
begin
  -- Serialize all attempt writes for this student+assignment for the rest of
  -- the transaction. The count below then sees every committed prior attempt.
  perform pg_advisory_xact_lock(hashtextextended(p_assignment::text || ':' || p_student::text, 0));
  select count(*) into n from public.quiz_attempts
   where assignment_id = p_assignment and student_id = p_student;
  if n >= 3 then
    raise exception 'Maximum quiz attempts reached.' using errcode = 'P0001';
  end if;
  insert into public.quiz_attempts (assignment_id, student_id, answers, score, passed)
  values (p_assignment, p_student, p_answers, p_score, p_passed)
  returning * into v;
  return v;
end $$;

revoke all on function public.record_quiz_attempt(uuid, uuid, jsonb, int, boolean) from public, anon, authenticated;
grant execute on function public.record_quiz_attempt(uuid, uuid, jsonb, int, boolean) to service_role;

-- Defense in depth: authenticated clients still have no INSERT grant, and a
-- trigger blocks even accidental privileged inserts beyond the limit.
create or replace function public.enforce_quiz_attempt_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.assignment_id::text || ':' || new.student_id::text, 0));
  select count(*) into n from public.quiz_attempts
   where assignment_id = new.assignment_id and student_id = new.student_id;
  if n >= 3 then
    raise exception 'Maximum quiz attempts reached.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists trg_quiz_attempt_limit on public.quiz_attempts;
create trigger trg_quiz_attempt_limit before insert on public.quiz_attempts
for each row execute function public.enforce_quiz_attempt_limit();

-- 9. Cross-tenant academic records: any instructor could SELECT all
--    quiz_attempts and all certificates via PostgREST. Scope both policies to
--    courses/batches the instructor owns.
drop policy if exists quiz_attempts_select on public.quiz_attempts;
create policy quiz_attempts_select on public.quiz_attempts for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (
      public.is_instructor()
      and exists (
        select 1 from public.assignments a
        join public.courses c on c.id = a.course_id
        where a.id = quiz_attempts.assignment_id
          and (
            c.instructor_id = auth.uid()
            or c.created_by = auth.uid()
            or public.is_instructor_of_batch(a.batch_id)
          )
      )
    )
  );

drop policy if exists certificates_select on public.certificates;
create policy certificates_select on public.certificates for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (
      public.is_instructor()
      and (
        exists (
          select 1 from public.courses c
          where c.id = certificates.course_id
            and (c.instructor_id = auth.uid() or c.created_by = auth.uid())
        )
        or exists (
          select 1 from public.batches b
          where b.id = certificates.batch_id and b.instructor_id = auth.uid()
        )
      )
    )
  );

-- 10. Assignment metadata: scope instructors to courses/batches they own.
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select to authenticated
  using (
    public.is_admin()
    or (public.current_role() = 'student' and public.is_enrolled_in_course(course_id))
    or (
      public.is_instructor()
      and (
        exists (
          select 1 from public.courses c
          where c.id = assignments.course_id
            and (c.instructor_id = auth.uid() or c.created_by = auth.uid())
        )
        or public.is_instructor_of_batch(batch_id)
      )
    )
  );

-- 11. Private Storage buckets are read through the API's signed URLs. The
--     service role bypasses RLS when minting those URLs, so direct reads can
--     be admin-only. This closes cross-tenant object reads even when a path
--     leaks. Local PostgREST has no storage schema, hence the guard.
do $storage$
begin
  if to_regclass('storage.objects') is not null then
    execute $p$drop policy if exists lesson_videos_read on storage.objects$p$;
    execute $p$create policy lesson_videos_read on storage.objects for select to authenticated
      using (bucket_id = 'lesson-videos' and public.is_admin())$p$;
    execute $p$drop policy if exists lesson_resources_read on storage.objects$p$;
    execute $p$create policy lesson_resources_read on storage.objects for select to authenticated
      using (bucket_id = 'lesson-resources' and public.is_admin())$p$;
    execute $p$drop policy if exists submissions_read on storage.objects$p$;
    execute $p$create policy submissions_read on storage.objects for select to authenticated
      using (bucket_id = 'submissions' and public.is_admin())$p$;
    execute $p$drop policy if exists receipts_read on storage.objects$p$;
    execute $p$create policy receipts_read on storage.objects for select to authenticated
      using (bucket_id = 'receipts-certificates' and public.is_admin())$p$;
  end if;
end $storage$;

-- 12. Quiz question metadata: instructors only for their own courses/batches.
--     correct_index remains hidden by the column grant above, but the question
--     text itself is also tenant data.
drop policy if exists quiz_questions_select on public.quiz_questions;
create policy quiz_questions_select on public.quiz_questions for select to authenticated
  using (
    public.is_admin()
    or (public.current_role() = 'student' and exists (
      select 1 from public.assignments a
      where a.id = quiz_questions.assignment_id
        and public.is_enrolled_in_course(a.course_id)))
    or (
      public.is_instructor()
      and exists (
        select 1 from public.assignments a
        join public.courses c on c.id = a.course_id
        where a.id = quiz_questions.assignment_id
          and (
            c.instructor_id = auth.uid()
            or c.created_by = auth.uid()
            or public.is_instructor_of_batch(a.batch_id)
          )
      )
    )
  );

-- 13. Announcements: instructors may post only to batches/courses they own,
--     and may read course-scoped announcements for courses they own.
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
  using (
    public.is_admin()
    or author_id = auth.uid()
    or (public.is_instructor() and (
      exists (select 1 from public.batches b
        where b.id = announcements.batch_id and b.instructor_id = auth.uid())
      or (batch_id is null and course_id is not null and exists (
        select 1 from public.courses c
        where c.id = announcements.course_id
          and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
    ))
    or (batch_id is not null and exists (
      select 1 from public.enrollments e
      where e.batch_id = announcements.batch_id and e.student_id = auth.uid()))
    or (batch_id is null and course_id is not null and public.is_enrolled_in_course(course_id))
  );

drop policy if exists announcements_insert on public.announcements;
create policy announcements_insert on public.announcements for insert to authenticated
  with check (
    author_id = auth.uid()
    and (
      public.is_admin()
      or (public.is_instructor() and (
        (batch_id is not null and exists (
          select 1 from public.batches b
          where b.id = announcements.batch_id and b.instructor_id = auth.uid()))
        or (batch_id is null and course_id is not null and exists (
          select 1 from public.courses c
          where c.id = announcements.course_id
            and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
      ))
    )
  );

-- 14. Course attribution: an instructor may only insert a course assigned to
--     themselves; admins may assign any instructor.
drop policy if exists courses_instructor_write on public.courses;
create policy courses_instructor_write on public.courses for all to authenticated
  using (
    public.is_admin()
    or (public.is_instructor() and (instructor_id = auth.uid() or created_by = auth.uid()))
  )
  with check (
    public.is_admin()
    or (public.is_instructor() and instructor_id = auth.uid())
  );

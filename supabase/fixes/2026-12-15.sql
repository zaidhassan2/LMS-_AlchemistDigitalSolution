-- ============================================================================
-- Enrolment funnel — 2026-12-15
-- Run in: Supabase Dashboard → SQL Editor (as postgres). Idempotent — safe
-- to re-run. This mirrors the new blocks appended to supabase/schema.sql.
-- ============================================================================

-- 1. Bank/transaction reference on payment requests.
alter table public.payment_requests
  add column if not exists reference text;

-- 2. enrollment_requests: student browse → request → admin approve.
create table if not exists public.enrollment_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  batch_id uuid not null references public.batches (id) on delete cascade,
  fee_plan text not null default 'full' check (fee_plan in ('full', 'installment')),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  rejection_reason text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists enrollment_requests_one_pending
  on public.enrollment_requests (student_id, course_id) where status = 'pending';
create index if not exists idx_enrollment_requests_student on public.enrollment_requests (student_id);
create index if not exists idx_enrollment_requests_status on public.enrollment_requests (status);

alter table public.enrollment_requests enable row level security;

drop policy if exists enrollment_requests_select on public.enrollment_requests;
create policy enrollment_requests_select on public.enrollment_requests for select to authenticated
  using (public.is_admin() or student_id = auth.uid());
-- No INSERT/UPDATE/DELETE policies: all writes via the backend service client.

-- 3. academy_settings: single-row payment instructions.
create table if not exists public.academy_settings (
  id boolean primary key default true check (id),
  payment_instructions text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.academy_settings (id) values (true) on conflict (id) do nothing;

alter table public.academy_settings enable row level security;

drop policy if exists academy_settings_select on public.academy_settings;
create policy academy_settings_select on public.academy_settings for select to authenticated
  using (true);

drop policy if exists academy_settings_admin_update on public.academy_settings;
create policy academy_settings_admin_update on public.academy_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 4. Atomic enrolment approval (service_role only).
create or replace function public.approve_enrollment_request(
  p_request_id uuid,
  p_admin uuid
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_req public.enrollment_requests%rowtype;
  v_batch public.batches%rowtype;
  v_course public.courses%rowtype;
  v_lessons int;
  v_enrollment_id uuid;
  v_fee int;
  v_plan public.fee_plan;
  v_label text;
begin
  select * into v_req from public.enrollment_requests
    where id = p_request_id for update;
  if not found then
    raise exception 'REQUEST_NOT_FOUND';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'NOT_PENDING';
  end if;

  select * into v_batch from public.batches
    where id = v_req.batch_id for update;
  if not found or v_batch.course_id <> v_req.course_id or not v_batch.is_active then
    raise exception 'BATCH_INVALID';
  end if;
  if v_batch.student_count >= v_batch.capacity then
    raise exception 'BATCH_FULL';
  end if;

  select * into v_course from public.courses where id = v_req.course_id;
  if not found or v_course.status <> 'published' then
    raise exception 'COURSE_INVALID';
  end if;

  if exists (
    select 1 from public.enrollments
    where student_id = v_req.student_id and course_id = v_req.course_id
  ) then
    raise exception 'ALREADY_ENROLLED';
  end if;

  select count(*) into v_lessons from public.lessons where course_id = v_req.course_id;
  v_fee := coalesce(v_course.fee_pkr, 0);
  v_plan := case when v_req.fee_plan = 'installment'
                 then 'installment'::public.fee_plan
                 else 'pending'::public.fee_plan end;
  v_label := case when v_req.fee_plan = 'installment'
                  then 'Instalment plan (' || v_course.instalments_count || 'x)'
                  else 'Full fee' end;

  insert into public.enrollments
    (student_id, batch_id, course_id, lessons_total, fee_plan)
  values
    (v_req.student_id, v_req.batch_id, v_req.course_id, v_lessons, v_plan)
  returning id into v_enrollment_id;

  insert into public.fee_plans
    (student_id, batch_id, course_id, plan, total_pkr, instalments_count)
  values
    (v_req.student_id, v_req.batch_id, v_req.course_id, v_plan, v_fee,
     v_course.instalments_count);

  insert into public.payments
    (student_id, batch_id, instalment_label, amount_pkr, paid_pkr, due_pkr,
     due_date, paid_at, status)
  values
    (v_req.student_id, v_req.batch_id, v_label, v_fee, 0, v_fee,
     current_date + 7, null,
     case when v_req.fee_plan = 'installment'
          then 'installment_plan'::public.payment_status
          else 'pending_dues'::public.payment_status end);

  update public.batches
    set student_count = student_count + 1
    where id = v_req.batch_id;

  update public.enrollment_requests
    set status = 'approved', reviewed_by = p_admin, reviewed_at = now()
    where id = p_request_id;

  return v_enrollment_id;
end $$;

revoke execute on function public.approve_enrollment_request(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.approve_enrollment_request(uuid, uuid)
  to service_role;

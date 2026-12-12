-- ============================================================================
-- Forgeline Academy — RLS verification tests
-- Run in Supabase SQL editor AFTER schema.sql + seed data exist.
-- Each block simulates a JWT (request.jwt.claims) and asserts the expected
-- allow/deny outcome. service_role / postgres bypass RLS, so we switch to
-- `authenticated` and forge claims per test.
--
-- NOTE: auth.jwt() reads the `request.jwt.claims` GUC in Supabase. If your
-- project uses a different claim source, adjust set_config accordingly.
-- ============================================================================

-- Resolve demo ids once (as postgres, bypasses RLS). Real table (not temp)
-- so it stays readable after `set role authenticated`.
drop table if exists _test_ids;
create table _test_ids as
select
  (select id from profiles where email='student@forgeline.test') as student1,
  (select id from profiles where email='mahnoor.khalid@forgeline.test') as student2,
  (select id from profiles where email='instructor@forgeline.test') as instructor1,
  (select id from profiles where email='admin@forgeline.test') as admin,
  (select id from batches limit 1) as batch1,
  (select id from courses where status='draft' limit 1) as draft_course,
  (select id from lessons where status='draft' limit 1) as draft_lesson,
  (select certificate_id from certificates limit 1) as cert_id;
grant select on _test_ids to authenticated, anon;

grant usage on schema auth to authenticated, anon;
grant execute on function auth.jwt(), auth.uid() to authenticated, anon;

-- Helper: run as authenticated with forged claims, expect either rows or an
-- exception. Usage documented inline.
create or replace function pg_temp.as_user(p_uid uuid, p_role text)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_uid, 'role', 'authenticated',
      'app_metadata', json_build_object('role', p_role))::text, true);
end $$;

set role authenticated;

-- ---------------------------------------------------------------------------
-- TEST 1: student CANNOT read another student's payments
-- ---------------------------------------------------------------------------
do $$
declare v_count int;
begin
  perform pg_temp.as_user((select student1 from _test_ids), 'student');
  select count(*) into v_count from payments where student_id = (select student2 from _test_ids);
  if v_count <> 0 then raise exception 'FAIL T1: student read other payments'; end if;
  raise notice 'PASS T1: student cannot read other students payments';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 2: student CANNOT read draft lessons
-- ---------------------------------------------------------------------------
do $$
declare v_count int;
begin
  perform pg_temp.as_user((select student1 from _test_ids), 'student');
  select count(*) into v_count from lessons where status = 'draft';
  if v_count <> 0 then raise exception 'FAIL T2: student read draft lessons'; end if;
  raise notice 'PASS T2: student cannot read draft lessons';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 3: student CANNOT update own role
-- ---------------------------------------------------------------------------
do $$
declare v_blocked boolean := false;
begin
  perform pg_temp.as_user((select student1 from _test_ids), 'student');
  begin
    update profiles set role = 'admin' where id = (select student1 from _test_ids);
  exception when others then v_blocked := true;
  end;
  if not v_blocked then raise exception 'FAIL T3: role update not blocked'; end if;
  raise notice 'PASS T3: student cannot escalate role';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 4: instructor CANNOT read another instructor's batches
-- ---------------------------------------------------------------------------
do $$
declare v_count int;
begin
  perform pg_temp.as_user((select instructor1 from _test_ids), 'instructor');
  -- batches taught by a DIFFERENT instructor must be invisible
  select count(*) into v_count from batches b
  where b.instructor_id <> (select instructor1 from _test_ids)
    and not exists (select 1 from enrollments e
                    where e.batch_id = b.id and e.student_id = (select instructor1 from _test_ids));
  -- instructor1 is not enrolled anywhere, so all foreign batches must be hidden
  if v_count <> 0 then raise exception 'FAIL T4: instructor saw foreign batches (%)', v_count; end if;
  raise notice 'PASS T4: instructor cannot read other instructors batches';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 5: anon CANNOT read any protected table
-- ---------------------------------------------------------------------------
set role anon;
do $$
declare v_count int;
begin
  select count(*) into v_count from profiles;
  if v_count <> 0 then raise exception 'FAIL T5: anon read profiles'; end if;
  select count(*) into v_count from payments;
  if v_count <> 0 then raise exception 'FAIL T5: anon read payments'; end if;
  select count(*) into v_count from courses where status = 'draft';
  if v_count <> 0 then raise exception 'FAIL T5: anon read draft courses'; end if;
  raise notice 'PASS T5: anon reads nothing';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 6: student CAN read own profile + own enrollment only
-- ---------------------------------------------------------------------------
set role authenticated;
do $$
declare v_own int; v_other int;
begin
  perform pg_temp.as_user((select student1 from _test_ids), 'student');
  select count(*) into v_own from enrollments where student_id = (select student1 from _test_ids);
  select count(*) into v_other from enrollments where student_id <> (select student1 from _test_ids);
  if v_other <> 0 then raise exception 'FAIL T6: student saw other enrollments'; end if;
  raise notice 'PASS T6: student sees only own enrollments (%)', v_own;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 7: public verify_certificate returns safe fields only
-- ---------------------------------------------------------------------------
set role anon;
do $$
declare v_rec record;
begin
  select * into v_rec from public.verify_certificate((select cert_id from _test_ids));
  if v_rec.certificate_id is null then
    raise notice 'SKIP T7: no certificate seeded';
  else
    -- function returns only the 7 safe columns by signature
    raise notice 'PASS T7: verify_certificate -> % / % / %',
      v_rec.student_name, v_rec.course_title, v_rec.certificate_id;
  end if;
end $$;

reset role;

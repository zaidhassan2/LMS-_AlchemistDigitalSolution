-- ============================================================================
-- Forgeline Academy — Supabase schema (PostgreSQL)
-- Idempotent: safe to run multiple times (create if not exists / drop policy
-- if exists). Enums are created once; tables use IF NOT EXISTS.
-- Run in the Supabase SQL editor or via `supabase db push`.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. ENUMS
-- ---------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('admin', 'instructor', 'student');
exception when duplicate_object then null; end $$;

do $$ begin
  create type course_status as enum ('draft', 'published');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lesson_type as enum ('video', 'notes', 'code');
exception when duplicate_object then null; end $$;

do $$ begin
  create type video_source as enum ('upload', 'url', 'none');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fee_plan as enum ('full_paid', 'installment', 'pending');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('paid', 'installment_plan', 'pending_dues');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_status as enum ('present', 'absent', 'late');
exception when duplicate_object then null; end $$;

do $$ begin
  create type assignment_kind as enum ('assignment', 'quiz');
exception when duplicate_object then null; end $$;

do $$ begin
  create type submission_status as enum ('submitted', 'graded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type enrollment_level as enum ('beginner', 'intermediate', 'advanced');
exception when duplicate_object then null; end $$;

do $$ begin
  create type enrollment_status as enum ('active', 'completed', 'dropped');
exception when duplicate_object then null; end $$;

do $$ begin
  create type conversation_kind as enum ('direct', 'batch');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 2. TABLES
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text not null default '',
  role user_role not null default 'student',
  avatar_initials text not null default '',
  avatar_color text not null default '#2F5BFF',
  city text not null default '',
  joined_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'Development',
  tag text not null default '',
  description text not null default '',
  duration_label text not null default '',
  modules_count int not null default 0,
  projects_count int not null default 0,
  fee_pkr int not null default 0 check (fee_pkr >= 0),
  instalments_count int not null default 1 check (instalments_count between 1 and 12),
  next_batch_date text not null default '',
  seats_left int not null default 0 check (seats_left >= 0),
  status course_status not null default 'draft',
  instructor_id uuid references public.profiles (id) on delete set null,
  thumbnail_url text,
  illustration text not null default 'code-blocks',
  topics jsonb not null default '[]'::jsonb,
  schedule_summary text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  course_id uuid not null references public.courses (id) on delete cascade,
  instructor_id uuid not null references public.profiles (id) on delete restrict,
  start_date date,
  timing text not null default '',
  capacity int not null default 30 check (capacity > 0),
  student_count int not null default 0,
  attendance_pct int not null default 0,
  completion_pct int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  batch_id uuid not null references public.batches (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  enrolled_at date not null default current_date,
  progress_pct int not null default 0 check (progress_pct between 0 and 100),
  lessons_completed int not null default 0,
  lessons_total int not null default 0,
  level enrollment_level not null default 'beginner',
  attendance_pct int not null default 0,
  fee_plan fee_plan not null default 'pending',
  status enrollment_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  position int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  lesson_number int not null default 1,
  title text not null,
  type lesson_type not null default 'video',
  duration_seconds int not null default 1800 check (duration_seconds > 0),
  position int not null default 1,
  video_source video_source not null default 'none',
  video_url text not null default '',
  storage_path text,
  overview text not null default '',
  due_label text,
  status course_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  label text not null,
  file_type text not null default 'PDF',
  size_bytes bigint not null default 0,
  storage_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('completed', 'in_progress', 'upcoming')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  session_date date not null,
  status attendance_status not null default 'present',
  marked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (batch_id, student_id, session_date)
);

create table if not exists public.fee_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  batch_id uuid not null references public.batches (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  plan fee_plan not null default 'pending',
  total_pkr int not null default 0 check (total_pkr >= 0),
  instalments_count int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  student_id uuid not null references public.profiles (id) on delete cascade,
  batch_id uuid not null references public.batches (id) on delete cascade,
  instalment_label text not null default '',
  amount_pkr int not null check (amount_pkr > 0),
  paid_pkr int not null default 0 check (paid_pkr >= 0),
  due_pkr int not null default 0 check (due_pkr >= 0),
  due_date date,
  paid_at timestamptz,
  status payment_status not null default 'pending_dues',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  batch_id uuid references public.batches (id) on delete set null,
  module_id uuid references public.modules (id) on delete set null,
  kind assignment_kind not null default 'assignment',
  title text not null,
  instructions text not null default '',
  deadline timestamptz not null,
  max_score int not null default 10 check (max_score > 0),
  pass_score int not null default 5 check (pass_score >= 0),
  required_for_certificate boolean not null default false,
  submission_type text not null default 'both' check (submission_type in ('file', 'github', 'both')),
  time_limit_minutes int,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  correct_index int not null default 0 check (correct_index >= 0),
  marks int not null default 1 check (marks > 0),
  position int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  file_path text,
  file_name text,
  github_url text,
  answers jsonb,
  score int,
  feedback text,
  status submission_status,
  is_late boolean not null default false,
  submitted_at timestamptz,
  graded_by uuid references public.profiles (id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score int not null default 0,
  passed boolean not null default false,
  submitted_at timestamptz not null default now(),
  unique (assignment_id, student_id, submitted_at)
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_id text not null unique,
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  batch_id uuid not null references public.batches (id) on delete cascade,
  grade text not null default 'Pass',
  status text not null default 'issued' check (status in ('issued', 'revoked')),
  issued_at date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind conversation_kind not null default 'direct',
  batch_id uuid references public.batches (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default '1970-01-01',
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.batches (id) on delete cascade,
  course_id uuid references public.courses (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  tag text not null default 'UPDATE',
  live_link text,
  created_at timestamptz not null default now()
);

create table if not exists public.announcement_reads (
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

create table if not exists public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches (id) on delete cascade,
  course_title text not null default '',
  title text not null,
  day_index int not null default 1 check (day_index between 0 and 6),
  date_num int,
  start_hour int not null default 18,
  duration_hours int not null default 1,
  kind text not null default 'live' check (kind in ('live', 'deadline', 'lab', 'review')),
  join_url text,
  instructor_name text not null default '',
  room_label text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. INDEXES (every FK + frequent filters)
-- ---------------------------------------------------------------------------
create index if not exists idx_courses_instructor on public.courses (instructor_id);
create index if not exists idx_courses_status on public.courses (status);
create index if not exists idx_batches_course on public.batches (course_id);
create index if not exists idx_batches_instructor on public.batches (instructor_id);
create index if not exists idx_enrollments_student on public.enrollments (student_id);
create index if not exists idx_enrollments_batch on public.enrollments (batch_id);
create index if not exists idx_enrollments_course on public.enrollments (course_id);
create index if not exists idx_modules_course on public.modules (course_id);
create index if not exists idx_lessons_module on public.lessons (module_id);
create index if not exists idx_lessons_course on public.lessons (course_id);
create index if not exists idx_lessons_status on public.lessons (status);
create index if not exists idx_lesson_resources_lesson on public.lesson_resources (lesson_id);
create index if not exists idx_lesson_progress_student on public.lesson_progress (student_id);
create index if not exists idx_lesson_progress_lesson on public.lesson_progress (lesson_id);
create index if not exists idx_attendance_batch on public.attendance (batch_id);
create index if not exists idx_attendance_student on public.attendance (student_id);
create index if not exists idx_attendance_date on public.attendance (session_date);
create index if not exists idx_fee_plans_student on public.fee_plans (student_id);
create index if not exists idx_payments_student on public.payments (student_id);
create index if not exists idx_payments_batch on public.payments (batch_id);
create index if not exists idx_assignments_course on public.assignments (course_id);
create index if not exists idx_assignments_batch on public.assignments (batch_id);
create index if not exists idx_assignments_module on public.assignments (module_id);
create index if not exists idx_quiz_questions_assignment on public.quiz_questions (assignment_id);
create index if not exists idx_submissions_assignment on public.submissions (assignment_id);
create index if not exists idx_submissions_student on public.submissions (student_id);
create index if not exists idx_quiz_attempts_assignment on public.quiz_attempts (assignment_id);
create index if not exists idx_quiz_attempts_student on public.quiz_attempts (student_id);
create index if not exists idx_certificates_student on public.certificates (student_id);
create index if not exists idx_certificates_course on public.certificates (course_id);
create unique index if not exists certificates_student_course_uniq
  on public.certificates (student_id, course_id) where status = 'issued';
create index if not exists idx_conversations_batch on public.conversations (batch_id);
create index if not exists idx_cp_user on public.conversation_participants (user_id);
create index if not exists idx_messages_conversation on public.messages (conversation_id);
create index if not exists idx_announcements_batch on public.announcements (batch_id);
create index if not exists idx_announcements_course on public.announcements (course_id);
create index if not exists idx_announcements_author on public.announcements (author_id);
create index if not exists idx_schedule_events_batch on public.schedule_events (batch_id);

-- ---------------------------------------------------------------------------
-- 4. HELPER FUNCTIONS (SECURITY DEFINER, fixed search_path)
-- ---------------------------------------------------------------------------

-- Role comes from the verified JWT app_metadata first, profiles.role second.
-- NEVER user_metadata — clients can write that themselves.
create or replace function public.current_role()
returns user_role
language sql stable security definer set search_path = public as $$
  select coalesce(
    case when auth.jwt() -> 'app_metadata' ->> 'role'
              in ('admin', 'instructor', 'student')
         then (auth.jwt() -> 'app_metadata' ->> 'role')::user_role
    end,
    (select role from public.profiles where id = auth.uid())
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role() = 'admin';
$$;

create or replace function public.is_instructor()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role() = 'instructor';
$$;

create or replace function public.is_instructor_of_batch(p_batch_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.batches b
    where b.id = p_batch_id and b.instructor_id = auth.uid()
  );
$$;

create or replace function public.is_enrolled_in_course(p_course_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments e
    where e.student_id = auth.uid() and e.course_id = p_course_id
  );
$$;

create or replace function public.course_completion_pct(p_student uuid, p_course uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(e.progress_pct, 0)
  from public.enrollments e
  where e.student_id = p_student and e.course_id = p_course;
$$;

create or replace function public.required_assignments_passed(p_student uuid, p_course uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int
  from public.submissions s
  join public.assignments a on a.id = s.assignment_id
  where a.course_id = p_course
    and a.required_for_certificate
    and s.student_id = p_student
    and s.status = 'graded'
    and s.score is not null
    and s.score >= a.pass_score;
$$;

-- Public certificate verification. SECURITY DEFINER so anon can call it,
-- but it returns ONLY safe fields — never email/phone/fee data.
create or replace function public.verify_certificate(p_certificate_id text)
returns table (
  certificate_id text,
  student_name text,
  course_title text,
  batch_name text,
  issue_date date,
  grade text,
  status text
)
language sql stable security definer set search_path = public as $$
  select c.certificate_id,
         p.full_name,
         co.title,
         b.name,
         c.issued_at,
         c.grade,
         c.status
  from public.certificates c
  join public.profiles p on p.id = c.student_id
  join public.courses co on co.id = c.course_id
  join public.batches b on b.id = c.batch_id
  where upper(c.certificate_id) = upper(trim(p_certificate_id))
    and c.status = 'issued';
$$;

-- ---------------------------------------------------------------------------
-- 5. TRIGGERS
-- ---------------------------------------------------------------------------

-- updated_at maintenance
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','courses','batches','enrollments','modules','lessons',
    'lesson_progress','attendance','fee_plans','payments','assignments',
    'submissions','certificates','messages','announcements'
  ] loop
    execute format('drop trigger if exists trg_touch on public.%I', t);
    execute format(
      'create trigger trg_touch before update on public.%I
       for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Profile auto-created on auth signup. Role may only be 'student' or
-- 'instructor' from signup metadata — 'admin' can NEVER be self-assigned.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role user_role := 'student';
  v_meta_role text := new.raw_app_meta_data ->> 'role';
  v_name text := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1));
begin
  -- Role comes from app_metadata ONLY (never user_metadata), validated
  -- against the enum; anything unexpected defaults to 'student'.
  if v_meta_role in ('admin', 'instructor', 'student') then
    v_role := v_meta_role::user_role;
  end if;
  insert into public.profiles (id, full_name, email, role, avatar_initials)
  values (
    new.id,
    v_name,
    new.email,
    v_role,
    upper(left(v_name, 1) || coalesce(
      case when position(' ' in v_name) > 0
           then substr(v_name, position(' ' in v_name) + 1, 1) end, ''))
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Receipt number sequence: FGL-R-0001, FGL-R-0002, ...
create sequence if not exists public.receipt_seq start 1;

create or replace function public.assign_receipt_no()
returns trigger language plpgsql as $$
begin
  if new.receipt_no is null or new.receipt_no = '' then
    new.receipt_no := 'FGL-R-' || lpad(nextval('public.receipt_seq')::text, 4, '0');
  end if;
  return new;
end $$;

drop trigger if exists trg_receipt_no on public.payments;
create trigger trg_receipt_no
  before insert on public.payments
  for each row execute function public.assign_receipt_no();

-- Recompute enrollment attendance_pct whenever attendance changes.
create or replace function public.recompute_enrollment_attendance()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_batch uuid := coalesce(new.batch_id, old.batch_id);
  v_student uuid := coalesce(new.student_id, old.student_id);
  v_total int;
  v_attended numeric;
begin
  select count(*),
         coalesce(sum(case a.status
           when 'present' then 1
           when 'late' then 0.5
           else 0 end), 0)
    into v_total, v_attended
  from public.attendance a
  where a.batch_id = v_batch and a.student_id = v_student;

  update public.enrollments e
  set attendance_pct = case when v_total = 0 then 0
                            else round((v_attended / v_total) * 100)::int end
  where e.batch_id = v_batch and e.student_id = v_student;
  return coalesce(new, old);
end $$;

drop trigger if exists trg_attendance_recompute on public.attendance;
create trigger trg_attendance_recompute
  after insert or update or delete on public.attendance
  for each row execute function public.recompute_enrollment_attendance();

-- Certificate id generator helper (used by API/service role).
create or replace function public.next_certificate_id()
returns text language sql volatile security definer set search_path = public as $$
  select 'FGL-' || to_char(now(), 'YYYY') || '-' || lpad(
    (select count(*) + 1 from public.certificates)::text, 4, '0');
$$;

-- ---------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.batches enable row level security;
alter table public.enrollments enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_resources enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.attendance enable row level security;
alter table public.fee_plans enable row level security;
alter table public.payments enable row level security;
alter table public.assignments enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.submissions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.certificates enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_reads enable row level security;
alter table public.schedule_events enable row level security;

-- Helper: drop+create policy pattern
-- profiles -------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (public.is_admin() or id = auth.uid() or public.current_role() in ('instructor','student'));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

drop policy if exists profiles_admin_write on public.profiles;
create policy profiles_admin_write on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Column-level guard: RLS cannot reliably prevent role self-escalation
-- (WITH CHECK subqueries on the same row can see the NEW value under EPQ).
-- A trigger sees OLD/NEW deterministically. Non-admin callers may never
-- change role; service-role calls (auth.uid() null) are unaffected.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Role cannot be changed';
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_profile_role on public.profiles;
create trigger trg_guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Account approval workflow ---------------------------------------------------
-- Public signups (student OR instructor) start 'pending' and stay banned until
-- an admin approves. Admin-created and seeded accounts remain 'approved'.
do $$
begin
  create type public.account_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null;
end $$;

alter table public.profiles
  add column if not exists status public.account_status not null default 'approved',
  add column if not exists signup_note text not null default '',
  add column if not exists rejection_reason text,
  add column if not exists reviewed_by uuid references public.profiles (id),
  add column if not exists reviewed_at timestamptz;

create index if not exists profiles_status_idx on public.profiles (status);

-- Same EPQ problem as role: RLS WITH CHECK cannot reliably pin these columns.
-- Non-admin callers may never change approval fields; service-role calls
-- (auth.uid() null) and admins are unaffected.
create or replace function public.guard_profile_status()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and (new.status is distinct from old.status
          or new.signup_note is distinct from old.signup_note
          or new.rejection_reason is distinct from old.rejection_reason
          or new.reviewed_by is distinct from old.reviewed_by
          or new.reviewed_at is distinct from old.reviewed_at) then
    raise exception 'Registration status cannot be changed';
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_profile_status on public.profiles;
create trigger trg_guard_profile_status
  before update on public.profiles
  for each row execute function public.guard_profile_status();

-- courses --------------------------------------------------------------------
drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses for select to authenticated
  using (
    public.is_admin()
    or status = 'published'
    or (public.is_instructor() and (instructor_id = auth.uid() or created_by = auth.uid()))
  );

drop policy if exists courses_instructor_write on public.courses;
create policy courses_instructor_write on public.courses for all to authenticated
  using (public.is_admin() or (public.is_instructor() and (instructor_id = auth.uid() or created_by = auth.uid())))
  with check (public.is_admin() or public.is_instructor());

-- batches --------------------------------------------------------------------
drop policy if exists batches_select on public.batches;
create policy batches_select on public.batches for select to authenticated
  using (
    public.is_admin()
    or instructor_id = auth.uid()
    or exists (select 1 from public.enrollments e where e.batch_id = batches.id and e.student_id = auth.uid())
  );

drop policy if exists batches_admin_write on public.batches;
create policy batches_admin_write on public.batches for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists batches_instructor_update_own on public.batches;
create policy batches_instructor_update_own on public.batches for update to authenticated
  using (public.is_instructor() and instructor_id = auth.uid())
  with check (public.is_instructor() and instructor_id = auth.uid());

-- enrollments ----------------------------------------------------------------
drop policy if exists enrollments_select on public.enrollments;
create policy enrollments_select on public.enrollments for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (public.is_instructor() and public.is_instructor_of_batch(batch_id))
  );

drop policy if exists enrollments_admin_write on public.enrollments;
create policy enrollments_admin_write on public.enrollments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- modules --------------------------------------------------------------------
drop policy if exists modules_select on public.modules;
create policy modules_select on public.modules for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = modules.course_id and c.status = 'published')
    or exists (select 1 from public.courses c where c.id = modules.course_id and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  );

drop policy if exists modules_write on public.modules;
create policy modules_write on public.modules for all to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = modules.course_id and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  ) with check (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = modules.course_id and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  );

-- lessons --------------------------------------------------------------------
drop policy if exists lessons_select on public.lessons;
create policy lessons_select on public.lessons for select to authenticated
  using (
    public.is_admin()
    or (status = 'published' and public.is_enrolled_in_course(course_id))
    or (public.is_instructor() and exists (
      select 1 from public.courses c where c.id = lessons.course_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  );

drop policy if exists lessons_write on public.lessons;
create policy lessons_write on public.lessons for all to authenticated
  using (
    public.is_admin()
    or (public.is_instructor() and exists (
      select 1 from public.courses c where c.id = lessons.course_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  ) with check (
    public.is_admin()
    or (public.is_instructor() and exists (
      select 1 from public.courses c where c.id = lessons.course_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  );

-- lesson_resources -----------------------------------------------------------
drop policy if exists lesson_resources_select on public.lesson_resources;
create policy lesson_resources_select on public.lesson_resources for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.lessons l
      where l.id = lesson_resources.lesson_id
        and ((l.status = 'published' and public.is_enrolled_in_course(l.course_id))
          or (public.is_instructor() and exists (
            select 1 from public.courses c where c.id = l.course_id
              and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))))
    )
  );

drop policy if exists lesson_resources_write on public.lesson_resources;
create policy lesson_resources_write on public.lesson_resources for all to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.lessons l join public.courses c on c.id = l.course_id
      where l.id = lesson_resources.lesson_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  ) with check (
    public.is_admin()
    or exists (
      select 1 from public.lessons l join public.courses c on c.id = l.course_id
      where l.id = lesson_resources.lesson_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  );

-- lesson_progress ------------------------------------------------------------
drop policy if exists lesson_progress_select on public.lesson_progress;
create policy lesson_progress_select on public.lesson_progress for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (public.is_instructor() and exists (
      select 1 from public.lessons l join public.batches b on b.course_id = l.course_id
      join public.enrollments e on e.batch_id = b.id and e.student_id = lesson_progress.student_id
      where l.id = lesson_progress.lesson_id and public.is_instructor_of_batch(b.id)))
  );

drop policy if exists lesson_progress_student_write on public.lesson_progress;
create policy lesson_progress_student_write on public.lesson_progress for all to authenticated
  using (student_id = auth.uid() and public.current_role() = 'student')
  with check (student_id = auth.uid() and public.current_role() = 'student');

drop policy if exists lesson_progress_admin_write on public.lesson_progress;
create policy lesson_progress_admin_write on public.lesson_progress for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- attendance -----------------------------------------------------------------
drop policy if exists attendance_select on public.attendance;
create policy attendance_select on public.attendance for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (public.is_instructor() and public.is_instructor_of_batch(batch_id))
  );

drop policy if exists attendance_mark on public.attendance;
create policy attendance_mark on public.attendance for all to authenticated
  using (
    public.is_admin()
    or (public.is_instructor() and public.is_instructor_of_batch(batch_id))
  ) with check (
    public.is_admin()
    or (public.is_instructor() and public.is_instructor_of_batch(batch_id))
  );

-- fee_plans ------------------------------------------------------------------
drop policy if exists fee_plans_select on public.fee_plans;
create policy fee_plans_select on public.fee_plans for select to authenticated
  using (public.is_admin() or student_id = auth.uid());

drop policy if exists fee_plans_admin_write on public.fee_plans;
create policy fee_plans_admin_write on public.fee_plans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- payments -------------------------------------------------------------------
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select to authenticated
  using (public.is_admin() or student_id = auth.uid());

drop policy if exists payments_admin_write on public.payments;
create policy payments_admin_write on public.payments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- payment_requests: student-initiated payment submissions awaiting admin
-- review. Approving one records the payment atomically; declining just
-- marks the request. Status transitions happen service-side only.
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  amount_pkr int not null check (amount_pkr > 0),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id)
);

alter table public.payment_requests enable row level security;

drop policy if exists payment_requests_select on public.payment_requests;
create policy payment_requests_select on public.payment_requests for select to authenticated
  using (public.is_admin() or student_id = auth.uid());

drop policy if exists payment_requests_insert on public.payment_requests;
create policy payment_requests_insert on public.payment_requests for insert to authenticated
  with check (
    public.current_role() = 'student'
    and student_id = auth.uid()
    and exists (
      select 1 from public.payments p
      where p.id = payment_id and p.student_id = auth.uid()
    )
  );

-- Status transitions (approve/decline) are admin-only. Students can never
-- update their own request rows.
drop policy if exists payment_requests_admin_update on public.payment_requests;
create policy payment_requests_admin_update on public.payment_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create index if not exists idx_payment_requests_student on public.payment_requests (student_id);
create index if not exists idx_payment_requests_status on public.payment_requests (status);

-- Bank/transaction reference captured with a payment request.
alter table public.payment_requests
  add column if not exists reference text;

-- enrollment_requests ---------------------------------------------------------
-- Student-initiated enrolment: browse → request → admin approves → fee due.
-- All writes go through the backend service client; authenticated users can
-- only SELECT their own rows (admins see all).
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

-- One pending request per student+course.
create unique index if not exists enrollment_requests_one_pending
  on public.enrollment_requests (student_id, course_id) where status = 'pending';
create index if not exists idx_enrollment_requests_student on public.enrollment_requests (student_id);
create index if not exists idx_enrollment_requests_status on public.enrollment_requests (status);

alter table public.enrollment_requests enable row level security;

drop policy if exists enrollment_requests_select on public.enrollment_requests;
create policy enrollment_requests_select on public.enrollment_requests for select to authenticated
  using (public.is_admin() or student_id = auth.uid());
-- No INSERT/UPDATE/DELETE policies for authenticated: writes happen only
-- through the backend service client after server-side validation.

-- academy_settings -----------------------------------------------------------
-- Single-row settings table (id is always true).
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

-- approve_enrollment_request -------------------------------------------------
-- Atomic approval: locks the batch, re-validates everything, then creates
-- enrollment + fee_plan + payment + count bump + request status in ONE
-- transaction. Executable by service_role only.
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

-- assignments ----------------------------------------------------------------
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select to authenticated
  using (
    public.is_admin()
    or public.is_instructor()
    or (public.current_role() = 'student' and public.is_enrolled_in_course(course_id))
  );

drop policy if exists assignments_write on public.assignments;
create policy assignments_write on public.assignments for all to authenticated
  using (
    public.is_admin()
    or (public.is_instructor() and exists (
      select 1 from public.courses c where c.id = assignments.course_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  ) with check (
    public.is_admin()
    or (public.is_instructor() and exists (
      select 1 from public.courses c where c.id = assignments.course_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  );

-- quiz_questions -------------------------------------------------------------
drop policy if exists quiz_questions_select on public.quiz_questions;
create policy quiz_questions_select on public.quiz_questions for select to authenticated
  using (
    public.is_admin()
    or public.is_instructor()
    -- Students may read questions only while taking the quiz is enforced
    -- server-side; RLS exposes the rows but NOT the correct_index semantics
    -- to the API response (API strips answers until submit).
    or (public.current_role() = 'student' and exists (
      select 1 from public.assignments a where a.id = quiz_questions.assignment_id
        and public.is_enrolled_in_course(a.course_id)))
  );

drop policy if exists quiz_questions_write on public.quiz_questions;
create policy quiz_questions_write on public.quiz_questions for all to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.assignments a join public.courses c on c.id = a.course_id
      where a.id = quiz_questions.assignment_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  ) with check (
    public.is_admin()
    or exists (
      select 1 from public.assignments a join public.courses c on c.id = a.course_id
      where a.id = quiz_questions.assignment_id
        and (c.instructor_id = auth.uid() or c.created_by = auth.uid()))
  );

-- submissions ----------------------------------------------------------------
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or (public.is_instructor() and exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id
        and (public.is_instructor_of_batch(a.batch_id) or exists (
          select 1 from public.courses c where c.id = a.course_id
            and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))))
  );

drop policy if exists submissions_student_write on public.submissions;
create policy submissions_student_write on public.submissions for insert to authenticated
  with check (student_id = auth.uid() and public.current_role() = 'student' and status is null);

drop policy if exists submissions_student_update on public.submissions;
create policy submissions_student_update on public.submissions for update to authenticated
  using (student_id = auth.uid() and public.current_role() = 'student')
  with check (student_id = auth.uid() and public.current_role() = 'student');

drop policy if exists submissions_grade on public.submissions;
create policy submissions_grade on public.submissions for update to authenticated
  using (
    public.is_admin()
    or (public.is_instructor() and exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id
        and (public.is_instructor_of_batch(a.batch_id) or exists (
          select 1 from public.courses c where c.id = a.course_id
            and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))))
  ) with check (
    public.is_admin()
    or (public.is_instructor() and exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id
        and (public.is_instructor_of_batch(a.batch_id) or exists (
          select 1 from public.courses c where c.id = a.course_id
            and (c.instructor_id = auth.uid() or c.created_by = auth.uid())))))
  );

-- quiz_attempts --------------------------------------------------------------
drop policy if exists quiz_attempts_select on public.quiz_attempts;
create policy quiz_attempts_select on public.quiz_attempts for select to authenticated
  using (public.is_admin() or student_id = auth.uid() or public.is_instructor());

drop policy if exists quiz_attempts_insert on public.quiz_attempts;
create policy quiz_attempts_insert on public.quiz_attempts for insert to authenticated
  with check (student_id = auth.uid() and public.current_role() = 'student');

-- certificates ----------------------------------------------------------------
drop policy if exists certificates_select on public.certificates;
create policy certificates_select on public.certificates for select to authenticated
  using (public.is_admin() or student_id = auth.uid() or public.is_instructor());

drop policy if exists certificates_admin_write on public.certificates;
create policy certificates_admin_write on public.certificates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- conversations ---------------------------------------------------------------

-- Participant check that bypasses RLS on conversation_participants (avoids
-- infinite recursion when used inside policies on that same table).
create or replace function public.is_conversation_participant(p_conv uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversation_participants
    where conversation_id = p_conv and user_id = auth.uid()
  );
$$;

drop policy if exists conversations_select on public.conversations;
create policy conversations_select on public.conversations for select to authenticated
  using (
    public.is_admin()
    or public.is_conversation_participant(conversations.id)
  );

drop policy if exists conversations_insert on public.conversations;
create policy conversations_insert on public.conversations for insert to authenticated
  with check (public.current_role() in ('student', 'instructor', 'admin'));

-- conversation_participants ---------------------------------------------------
drop policy if exists cp_select on public.conversation_participants;
create policy cp_select on public.conversation_participants for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.is_conversation_participant(conversation_participants.conversation_id)
  );

drop policy if exists cp_insert on public.conversation_participants;
create policy cp_insert on public.conversation_participants for insert to authenticated
  with check (
    user_id = auth.uid()
    or public.is_admin()
    or public.is_conversation_participant(conversation_participants.conversation_id)
  );

-- messages --------------------------------------------------------------------
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select to authenticated
  using (
    public.is_admin()
    or public.is_conversation_participant(messages.conversation_id)
  );

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_participant(messages.conversation_id)
  );

-- announcements ---------------------------------------------------------------
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
  using (
    public.is_admin()
    or author_id = auth.uid()
    or (public.is_instructor() and exists (
      select 1 from public.batches b where b.id = announcements.batch_id and b.instructor_id = auth.uid()))
    or (batch_id is not null and exists (
      select 1 from public.enrollments e where e.batch_id = announcements.batch_id and e.student_id = auth.uid()))
    or (batch_id is null and course_id is not null and public.is_enrolled_in_course(course_id))
  );

drop policy if exists announcements_insert on public.announcements;
create policy announcements_insert on public.announcements for insert to authenticated
  with check (
    author_id = auth.uid()
    and (public.is_admin()
      or (public.is_instructor() and (
        batch_id is null
        or exists (select 1 from public.batches b where b.id = announcements.batch_id and b.instructor_id = auth.uid()))))
  );

-- announcement_reads ---------------------------------------------------------
drop policy if exists announcement_reads_select on public.announcement_reads;
create policy announcement_reads_select on public.announcement_reads for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists announcement_reads_write on public.announcement_reads;
create policy announcement_reads_write on public.announcement_reads for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- schedule_events --------------------------------------------------------------
drop policy if exists schedule_events_select on public.schedule_events;
create policy schedule_events_select on public.schedule_events for select to authenticated
  using (
    public.is_admin()
    or public.is_instructor_of_batch(batch_id)
    or exists (select 1 from public.enrollments e where e.batch_id = schedule_events.batch_id and e.student_id = auth.uid())
  );

drop policy if exists schedule_events_write on public.schedule_events;
create policy schedule_events_write on public.schedule_events for all to authenticated
  using (public.is_admin() or public.is_instructor_of_batch(batch_id))
  with check (public.is_admin() or public.is_instructor_of_batch(batch_id));

-- ---------------------------------------------------------------------------
-- 6b. ANALYTICS RPCs — computed in SQL, never row-loaded into the API.
-- ---------------------------------------------------------------------------
create or replace function public.analytics_admin()
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'active_students', (select count(*) from profiles where role = 'student'),
    'published_courses', (select count(*) from courses where status = 'published'),
    'avg_batch_completion', coalesce((select round(avg(progress_pct)) from enrollments), 0),
    'active_batches', (select count(*) from batches where is_active),
    'pending_dues_pkr', coalesce((select sum(due_pkr) from payments where due_pkr > 0), 0),
    'to_grade', (select count(*) from submissions where status = 'submitted'),
    'batch_completion', coalesce((
      select jsonb_agg(jsonb_build_object('name', b.name, 'pct', coalesce(bc.pct, 0)) order by b.name)
      from batches b
      left join lateral (select round(avg(e.progress_pct)) as pct from enrollments e where e.batch_id = b.id) bc on true
    ), '[]'::jsonb),
    'recent_messages', coalesce((
      select jsonb_agg(x order by x.sent_at desc) from (
        select m.body, m.created_at as sent_at, p.full_name as sender_name
        from messages m join profiles p on p.id = m.sender_id
        order by m.created_at desc limit 5
      ) x
    ), '[]'::jsonb)
  );
$$;

create or replace function public.analytics_instructor(p_uid uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_batches uuid[];
  v_courses uuid[];
  v_result jsonb;
begin
  select coalesce(array_agg(id), '{}') into v_batches from batches where instructor_id = p_uid;
  select coalesce(array_agg(id), '{}') into v_courses from courses where instructor_id = p_uid or created_by = p_uid;

  select jsonb_build_object(
    'active_students', (
      select count(distinct e.student_id) from enrollments e
      where e.batch_id = any(v_batches) or e.course_id = any(v_courses)
    ),
    'published_courses', (select count(*) from courses where status = 'published' and id = any(v_courses)),
    'avg_batch_completion', coalesce((
      select round(avg(e.progress_pct)) from enrollments e
      where e.batch_id = any(v_batches) or e.course_id = any(v_courses)
    ), 0),
    'active_batches', (select count(*) from batches where id = any(v_batches) and is_active),
    'pending_dues_pkr', coalesce((
      select sum(pay.due_pkr) from payments pay
      where pay.due_pkr > 0 and (pay.batch_id = any(v_batches))
    ), 0),
    'to_grade', (
      select count(*) from submissions s join assignments a on a.id = s.assignment_id
      where s.status = 'submitted'
        and (a.course_id = any(v_courses) or a.batch_id = any(v_batches))
    ),
    'batch_completion', coalesce((
      select jsonb_agg(jsonb_build_object('name', b.name, 'pct', coalesce(bc.pct, 0)) order by b.name)
      from batches b
      left join lateral (select round(avg(e.progress_pct)) as pct from enrollments e where e.batch_id = b.id) bc on true
      where b.id = any(v_batches)
    ), '[]'::jsonb),
    'recent_messages', coalesce((
      select jsonb_agg(x order by x.sent_at desc) from (
        select m.body, m.created_at as sent_at, p.full_name as sender_name
        from messages m
        join profiles p on p.id = m.sender_id
        join conversation_participants cp on cp.conversation_id = m.conversation_id and cp.user_id = p_uid
        order by m.created_at desc limit 5
      ) x
    ), '[]'::jsonb)
  ) into v_result;
  return v_result;
end $$;

revoke all on function public.analytics_admin() from public;
revoke all on function public.analytics_instructor(uuid) from public;
grant execute on function public.analytics_admin() to authenticated, service_role;
grant execute on function public.analytics_instructor(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 7. STORAGE BUCKETS + POLICIES
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('thumbnails', 'thumbnails', true),
  ('lesson-videos', 'lesson-videos', false),
  ('lesson-resources', 'lesson-resources', false),
  ('submissions', 'submissions', false),
  ('receipts-certificates', 'receipts-certificates', false)
on conflict (id) do nothing;

-- Per-bucket upload limits enforced by Supabase Storage itself (defense in
-- depth behind the API's own file rules). Idempotent updates.
update storage.buckets set file_size_limit = 62914560, allowed_mime_types = '{video/mp4,video/webm}' where id = 'lesson-videos';
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = '{application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/zip,application/x-zip-compressed}' where id = 'lesson-resources';
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = '{application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip,application/x-zip-compressed,image/png,image/jpeg}' where id = 'submissions';
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = '{application/pdf,image/png,image/jpeg}' where id = 'receipts-certificates';
update storage.buckets set file_size_limit = 2097152, allowed_mime_types = '{image/jpeg,image/png,image/webp}' where id = 'thumbnails';

-- thumbnails: public read; instructor/admin write
drop policy if exists thumbnails_public_read on storage.objects;
create policy thumbnails_public_read on storage.objects for select
  using (bucket_id = 'thumbnails');

drop policy if exists thumbnails_write on storage.objects;
create policy thumbnails_write on storage.objects for insert to authenticated
  with check (bucket_id = 'thumbnails' and (public.is_admin() or public.is_instructor()));

drop policy if exists thumbnails_update on storage.objects;
create policy thumbnails_update on storage.objects for update to authenticated
  using (bucket_id = 'thumbnails' and (public.is_admin() or public.is_instructor()))
  with check (bucket_id = 'thumbnails');

drop policy if exists thumbnails_delete on storage.objects;
create policy thumbnails_delete on storage.objects for delete to authenticated
  using (bucket_id = 'thumbnails' and (public.is_admin() or public.is_instructor()));

-- lesson-videos: read for enrolled students (published lessons) + staff;
-- write for course owner instructor/admin. Signed URLs are issued by the API.
drop policy if exists lesson_videos_read on storage.objects;
create policy lesson_videos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-videos'
    and (public.is_admin() or public.is_instructor()
      or (storage.foldername(name))[1] in (
        select l.id::text from public.lessons l
        where l.status = 'published' and public.is_enrolled_in_course(l.course_id)))
  );

drop policy if exists lesson_videos_write on storage.objects;
create policy lesson_videos_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lesson-videos'
    and (public.is_admin() or public.is_instructor())
    and (storage.foldername(name))[1] in (
      select l.id::text from public.lessons l
      join public.courses c on c.id = l.course_id
      where c.instructor_id = auth.uid() or c.created_by = auth.uid())
  );

drop policy if exists lesson_videos_delete on storage.objects;
create policy lesson_videos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'lesson-videos'
    and (public.is_admin() or (public.is_instructor() and (storage.foldername(name))[1] in (
      select l.id::text from public.lessons l
      join public.courses c on c.id = l.course_id
      where c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  );

-- lesson-resources: same ownership model as lesson-videos
drop policy if exists lesson_resources_read on storage.objects;
create policy lesson_resources_read on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-resources'
    and (public.is_admin() or public.is_instructor()
      or (storage.foldername(name))[1] in (
        select l.id::text from public.lessons l
        where l.status = 'published' and public.is_enrolled_in_course(l.course_id)))
  );

drop policy if exists lesson_resources_write on storage.objects;
create policy lesson_resources_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lesson-resources'
    and (public.is_admin() or public.is_instructor())
    and (storage.foldername(name))[1] in (
      select l.id::text from public.lessons l
      join public.courses c on c.id = l.course_id
      where c.instructor_id = auth.uid() or c.created_by = auth.uid())
  );

drop policy if exists lesson_resources_delete on storage.objects;
create policy lesson_resources_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'lesson-resources'
    and (public.is_admin() or (public.is_instructor() and (storage.foldername(name))[1] in (
      select l.id::text from public.lessons l
      join public.courses c on c.id = l.course_id
      where c.instructor_id = auth.uid() or c.created_by = auth.uid())))
  );

-- submissions: student writes under own id prefix; staff read
drop policy if exists submissions_read on storage.objects;
create policy submissions_read on storage.objects for select to authenticated
  using (
    bucket_id = 'submissions'
    and (public.is_admin() or public.is_instructor()
      or (storage.foldername(name))[1] = auth.uid()::text)
  );

drop policy if exists submissions_write on storage.objects;
create policy submissions_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'submissions'
    and public.current_role() = 'student'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists submissions_delete on storage.objects;
create policy submissions_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'submissions'
    and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text)
  );

-- receipts-certificates: owner + admin + instructor of the batch read
drop policy if exists receipts_read on storage.objects;
create policy receipts_read on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts-certificates'
    and (public.is_admin() or public.is_instructor()
      or (storage.foldername(name))[1] = auth.uid()::text)
  );

drop policy if exists receipts_write on storage.objects;
create policy receipts_write on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts-certificates' and public.is_admin());

-- ---------------------------------------------------------------------------
-- 8. GRANTS (API uses authenticated role; service role bypasses RLS anyway)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- Supabase's service_role already has BYPASSRLS; on self-hosted stacks the
-- ALTER may fail (reserved role) — treat as best-effort, never fatal.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    begin
      alter role service_role bypassrls;
    exception when others then
      null; -- hosted Supabase: already bypasses RLS
    end;
  end if;
end $$;

-- Mirror Supabase default privileges so anon/authenticated get table-level
-- access and RLS (not GRANT) is what actually gates rows.
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant all on all tables in schema public to %I', r);
      execute format('grant all on all sequences in schema public to %I', r);
      execute format('grant execute on all functions in schema public to %I', r);
      execute format(
        'alter default privileges in schema public grant all on tables to %I', r);
      execute format(
        'alter default privileges in schema public grant all on sequences to %I', r);
      execute format(
        'alter default privileges in schema public grant execute on functions to %I', r);
    end if;
  end loop;
end $$;

-- ============================================================================
-- SECURITY HARDENING (appended after the base schema)
-- Fixes found in the QA audit:
--   1. Students could SELECT quiz_questions.correct_index via PostgREST.
--   2. Students could INSERT quiz_attempts with arbitrary score/passed.
--   3. Students could UPDATE their own graded submission (score/feedback/status).
--   4. Students could INSERT lesson_progress for unenrolled/draft lessons.
--   5. Any authenticated user could read every profile (email/phone PII).
-- All writes that carry trust-sensitive columns now go through the service
-- role in the API; authenticated clients may only read what RLS allows.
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
--     Previously any instructor could SELECT every assignment via PostgREST.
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

-- 11. Private Storage objects: browsers never read buckets directly. The API
--     authorizes the row and returns a short-lived signed URL minted with the
--     service role, so broad authenticated read policies only widen exposure.
--     Keep direct reads admin-only; keep upload/delete policies scoped.
drop policy if exists lesson_videos_read on storage.objects;
create policy lesson_videos_read on storage.objects for select to authenticated
  using (bucket_id = 'lesson-videos' and public.is_admin());

drop policy if exists lesson_resources_read on storage.objects;
create policy lesson_resources_read on storage.objects for select to authenticated
  using (bucket_id = 'lesson-resources' and public.is_admin());

drop policy if exists submissions_read on storage.objects;
create policy submissions_read on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and public.is_admin());

drop policy if exists receipts_read on storage.objects;
create policy receipts_read on storage.objects for select to authenticated
  using (bucket_id = 'receipts-certificates' and public.is_admin());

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

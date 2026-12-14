-- ============================================================================
-- One-off production fixes — 2026-12-14
-- Run in: Supabase Dashboard → SQL Editor (as postgres). Idempotent — safe
-- to re-run. Review each block before executing.
-- ============================================================================

-- ── 1. profiles.role repair ─────────────────────────────────────────────────
-- Accounts created while the auth trigger/service path failed to set
-- profiles.role='instructor' show up as 'student' in /admin/instructors and
-- the course Assign-instructor picker. Re-sync every profile's role from
-- auth.users.raw_app_meta_data->>'role' (the authoritative source).
update public.profiles p
set role = (u.raw_app_meta_data ->> 'role')::public.user_role
from auth.users u
where p.id = u.id
  and u.raw_app_meta_data ->> 'role' in ('admin', 'instructor', 'student')
  and p.role is distinct from (u.raw_app_meta_data ->> 'role')::public.user_role;

-- Also refresh the trigger so FUTURE auth users get the validated role
-- (app_metadata only, enum-checked, defaults to 'student').
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role user_role := 'student';
  v_meta_role text := new.raw_app_meta_data ->> 'role';
  v_name text := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1));
begin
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

-- ── 2. Duplicate payment rows ───────────────────────────────────────────────
-- seed.sql used to insert id-less payment rows on every run while
-- scripts/seed.ts upserts fixed-id rows — same logical fee (student+batch+
-- instalment_label) existed twice. seed.sql no longer inserts payments and
-- seed.ts now skips logical duplicates, but existing dupes must be removed.

-- STEP A — review first: lists every duplicated logical payment pair.
select student_id, batch_id, instalment_label, count(*) as copies,
       array_agg(id order by created_at) as payment_ids
from public.payments
group by student_id, batch_id, instalment_label
having count(*) > 1;

-- STEP B — delete the three fixed-id seed rows (and their dependent
-- payment_requests, which cascade). The id-less seed.sql duplicates remain
-- as the canonical rows. ⚠️ RUN STEP A FIRST and confirm the ids below are
-- the fixed-seed copies, not rows you want to keep.
delete from public.payments
where id in (
  'b0000000-0000-4000-8000-000000000c01',
  'b0000000-0000-4000-8000-000000000c02',
  'b0000000-0000-4000-8000-000000000c03'
);
-- payment_requests rows referencing these payments are removed automatically
-- by the ON DELETE CASCADE foreign key; payments.receipt_no lives on the
-- payments row itself, so no separate receipt cleanup is needed.

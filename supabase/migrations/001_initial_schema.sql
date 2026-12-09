-- MAGNETRA Engineering Academy — initial database schema
-- Run this whole file in the Supabase SQL Editor before deploying Edge Functions.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  role text not null default 'student' check (role in ('student', 'owner')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_config (
  id integer primary key check (id = 1),
  owner_user_id uuid unique references auth.users(id) on delete restrict,
  owner_claimed_at timestamptz,
  created_at timestamptz not null default now()
);

insert into public.site_config (id) values (1) on conflict (id) do nothing;

create table if not exists public.practice_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  quiz_id text not null,
  score integer not null check (score >= 0),
  total integer not null check (total > 0 and score <= total),
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists profiles_username_idx on public.profiles (username);
create index if not exists practice_results_student_created_idx on public.practice_results (student_id, created_at desc);

-- The auth trigger creates every account as a student. The owner role is only
-- granted by claim_owner_account(), which is callable by the Edge Function's service role.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(new.email, '@', 1)));
  insert into public.profiles (id, username, role, is_active)
  values (new.id, requested_username, 'student', true);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_magnetra on auth.users;
create trigger on_auth_user_created_magnetra
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

-- A transaction lock makes the single-owner claim race-safe: only the first
-- account can be written to site_config.owner_user_id.
create or replace function public.claim_owner_account(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_rows integer;
begin
  perform pg_advisory_xact_lock(904202612);

  update public.site_config
     set owner_user_id = p_user_id,
         owner_claimed_at = now()
   where id = 1
     and owner_user_id is null;

  get diagnostics updated_rows = row_count;
  if updated_rows <> 1 then
    return false;
  end if;

  update public.profiles
     set role = 'owner'
   where id = p_user_id;

  return true;
end;
$$;

revoke all on function public.claim_owner_account(uuid) from public, anon, authenticated;
grant execute on function public.claim_owner_account(uuid) to service_role;

create or replace function public.is_magnetra_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner' and is_active = true
  );
$$;

revoke all on function public.is_magnetra_owner() from public;
grant execute on function public.is_magnetra_owner() to authenticated;

alter table public.profiles enable row level security;
alter table public.site_config enable row level security;
alter table public.practice_results enable row level security;

-- Users can read their own profile; the owner can read all profiles.
drop policy if exists "profile_select_self_or_owner" on public.profiles;
create policy "profile_select_self_or_owner"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_magnetra_owner());

-- Only the owner can suspend/reactivate student profiles. Student clients have
-- no insert policy and cannot modify their own role or active state.
drop policy if exists "profile_update_owner_only" on public.profiles;
create policy "profile_update_owner_only"
on public.profiles for update to authenticated
using (public.is_magnetra_owner())
with check (public.is_magnetra_owner());

-- Students can save and read only their own practice attempts. The owner can
-- read all attempts for academy-level review.
drop policy if exists "practice_results_select_own_or_owner" on public.practice_results;
create policy "practice_results_select_own_or_owner"
on public.practice_results for select to authenticated
using (student_id = auth.uid() or public.is_magnetra_owner());

drop policy if exists "practice_results_insert_own" on public.practice_results;
create policy "practice_results_insert_own"
on public.practice_results for insert to authenticated
with check (student_id = auth.uid());

-- Owner identity is never readable or writable directly by browser clients.
revoke all on public.site_config from anon, authenticated;
revoke all on public.profiles from anon;
revoke all on public.practice_results from anon;
grant select on public.profiles to authenticated;
grant update (is_active) on public.profiles to authenticated;
grant select, insert on public.practice_results to authenticated;

comment on table public.profiles is 'MAGNETRA username, account role and account status.';
comment on table public.site_config is 'Single owner claim. Keep access restricted to the service role.';
comment on table public.practice_results is 'Saved student practice quiz results.';

-- SkillSignal: run this once in the Supabase SQL Editor. It is safe to run again.
-- Emails and hashed passwords live in Supabase's own auth.users table. This table holds the rest.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  interests text[] not null default '{}',
  locations text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Row Level Security: each signed-in user can reach only their own row.
alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, interests, locations) on public.profiles to authenticated;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Make a profile automatically whenever an account is created.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100));
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for any accounts made before this script ran.
insert into public.profiles (id, full_name)
select id, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 100) from auth.users
on conflict (id) do nothing;

-- Profile page details.
alter table public.profiles
  add column if not exists first_name text not null default '' check (char_length(first_name) <= 50),
  add column if not exists last_name text not null default '' check (char_length(last_name) <= 50),
  add column if not exists university text not null default '' check (char_length(university) <= 100),
  add column if not exists major text not null default '' check (char_length(major) <= 100),
  add column if not exists grad_month smallint check (grad_month between 1 and 12),
  add column if not exists grad_year smallint check (grad_year between 2000 and 2100);
grant update (first_name, last_name, university, major, grad_month, grad_year) on public.profiles to authenticated;

-- Favorited jobs. A copy of the job is kept, so it stays listed after the posting disappears.
create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id text not null check (char_length(job_id) <= 300),
  company text not null check (char_length(company) <= 200),
  title text not null check (char_length(title) <= 300),
  location text not null default '' check (char_length(location) <= 3000),
  url text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  posted timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
alter table public.favorites enable row level security;
revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;

drop policy if exists "Read own favorites" on public.favorites;
create policy "Read own favorites" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Add own favorites" on public.favorites;
create policy "Add own favorites" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Remove own favorites" on public.favorites;
create policy "Remove own favorites" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Skills the user confirmed. The resume itself is never stored.
alter table public.profiles add column if not exists skills text[] not null default '{}';
grant update (skills) on public.profiles to authenticated;

-- Only the name of the last resume read, never the file.
alter table public.profiles add column if not exists resume_name text check (char_length(resume_name) <= 200);
grant update (resume_name) on public.profiles to authenticated;

-- Lets a signed-in person delete their own account. Profile and favorites go with it.
-- It takes no input, so nobody can use it to delete someone else.
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

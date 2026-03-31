-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ==========================================
-- 1. PROFILES TABLE (Extends Supabase Auth)
-- ==========================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  role text default 'admin'::text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS for profiles
alter table public.profiles enable row level security;

create policy "Admins can view profiles"
  on public.profiles for select
  using (auth.uid() = id);

-- ==========================================
-- 2. GROUPS TABLE (WAHA Groups)
-- ==========================================
create table public.groups (
  id uuid default uuid_generate_v4() primary key,
  group_id text not null unique,
  group_name text not null,
  route_type text,
  invited_by_id text,
  invited_by_name text,
  invited_at timestamp with time zone default timezone('utc'::text, now()),
  is_active boolean default true not null
);

-- RLS for groups
alter table public.groups enable row level security;

create policy "Admins can manage groups"
  on public.groups for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- ==========================================
-- 3. CHAT LOGS TABLE
-- ==========================================
create table public.chat_logs (
  id uuid default uuid_generate_v4() primary key,
  group_id text references public.groups(group_id) on delete cascade not null,
  sender_id text not null,
  sender_name text not null,
  message_body text not null,
  timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS for chat_logs
alter table public.chat_logs enable row level security;

create policy "Admins can view chat logs"
  on public.chat_logs for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- ==========================================
-- TRIGGERS
-- ==========================================
-- Auto-create profile on signup
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'admin');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

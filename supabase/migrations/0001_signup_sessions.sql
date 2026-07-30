create table public.signup_sessions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table public.signup_entries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.signup_sessions(id) on delete cascade,
  team_name text not null,
  participants text,
  submitted_by text not null,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now()
);

alter table public.signup_sessions enable row level security;
alter table public.signup_entries enable row level security;

create policy "Anyone can read signup sessions"
  on public.signup_sessions for select
  to anon
  using (true);

create policy "Anyone can insert signup sessions"
  on public.signup_sessions for insert
  to anon
  with check (true);

create policy "Anyone can update signup sessions"
  on public.signup_sessions for update
  to anon
  using (true);

create policy "Anyone can read signup entries"
  on public.signup_entries for select
  to anon
  using (true);

create policy "Anyone can insert signup entries"
  on public.signup_entries for insert
  to anon
  with check (true);

create policy "Anyone can update signup entries"
  on public.signup_entries for update
  to anon
  using (true);

create policy "Anyone can delete signup entries"
  on public.signup_entries for delete
  to anon
  using (true);

alter publication supabase_realtime add table public.signup_entries;

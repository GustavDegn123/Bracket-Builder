create table public.live_tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  format text not null,
  state jsonb not null,
  edit_token text not null,
  status text not null default 'active' check (status in ('active', 'finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.live_tournaments enable row level security;

create policy "Anyone can read live tournaments"
  on public.live_tournaments for select
  to anon
  using (true);

create policy "Anyone can create live tournaments"
  on public.live_tournaments for insert
  to anon
  with check (true);

create policy "Only the owner token can update"
  on public.live_tournaments for update
  to anon
  using (edit_token = (current_setting('request.headers', true)::json ->> 'x-edit-token'))
  with check (edit_token = (current_setting('request.headers', true)::json ->> 'x-edit-token'));

create policy "Only the owner token can delete"
  on public.live_tournaments for delete
  to anon
  using (edit_token = (current_setting('request.headers', true)::json ->> 'x-edit-token'));

alter publication supabase_realtime add table public.live_tournaments;

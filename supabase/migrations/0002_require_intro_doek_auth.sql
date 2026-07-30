drop policy if exists "Anyone can read tournament history" on public.tournament_history;
drop policy if exists "Anyone can insert tournament history" on public.tournament_history;
drop policy if exists "Anyone can delete tournament history" on public.tournament_history;

create policy "intro doek only"
  on public.tournament_history for all
  to authenticated
  using (lower(auth.jwt() ->> 'email') like '%@intro.doek.dk')
  with check (lower(auth.jwt() ->> 'email') like '%@intro.doek.dk');

drop policy if exists "Anyone can read signup sessions" on public.signup_sessions;
drop policy if exists "Anyone can insert signup sessions" on public.signup_sessions;
drop policy if exists "Anyone can update signup sessions" on public.signup_sessions;

create policy "intro doek only"
  on public.signup_sessions for all
  to authenticated
  using (lower(auth.jwt() ->> 'email') like '%@intro.doek.dk')
  with check (lower(auth.jwt() ->> 'email') like '%@intro.doek.dk');

drop policy if exists "Anyone can read signup entries" on public.signup_entries;
drop policy if exists "Anyone can insert signup entries" on public.signup_entries;
drop policy if exists "Anyone can update signup entries" on public.signup_entries;
drop policy if exists "Anyone can delete signup entries" on public.signup_entries;

create policy "intro doek only"
  on public.signup_entries for all
  to authenticated
  using (lower(auth.jwt() ->> 'email') like '%@intro.doek.dk')
  with check (lower(auth.jwt() ->> 'email') like '%@intro.doek.dk');

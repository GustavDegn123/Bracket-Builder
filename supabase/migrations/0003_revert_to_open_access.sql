drop policy if exists "intro doek only" on public.tournament_history;

create policy "Anyone can read tournament history"
  on public.tournament_history for select
  to anon
  using (true);

create policy "Anyone can insert tournament history"
  on public.tournament_history for insert
  to anon
  with check (true);

create policy "Anyone can delete tournament history"
  on public.tournament_history for delete
  to anon
  using (true);

drop policy if exists "intro doek only" on public.signup_sessions;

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

drop policy if exists "intro doek only" on public.signup_entries;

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

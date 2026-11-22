alter table public.profiles add column bio text;
alter table only public.posts add column if not exists published_at timestamp with time zone;
alter table public.posts drop column body;

create policy "own profile" on public.profiles
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "read posts" on public.posts for select using (published_at is not null);

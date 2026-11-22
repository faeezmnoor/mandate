-- Policies created inside DO blocks: guarded, literal execute, and one that is retired later.
do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'owner reads account') then
    create policy "owner reads account" on public.accounts
      for select to authenticated
      using (owner_id = auth.uid());
  end if;
  execute 'alter table public.notes enable row level security';
  execute 'create policy "members read notes" on public.notes for select to authenticated using (account_id in (select id from public.accounts where owner_id = auth.uid()))';
  execute 'create policy "temporary notes access" on public.notes for all using (true)';
end
$$ language plpgsql;

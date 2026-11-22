do $migrate$
declare t text;
begin
  drop policy if exists "temporary notes access" on public.notes;
  execute 'alter table public.accounts add column plan text';
  foreach t in array array['accounts', 'notes'] loop
    execute format('create policy %I on public.%I for delete using (false)', 'no delete ' || t, t);
  end loop;
end
$migrate$;

create table public.accounts (id uuid primary key, name text not null);
create table public.notes (id uuid primary key, account_id uuid not null references public.accounts(id), body text);
alter table public.notes enable row level security;
create policy "notes of my account" on public.notes for select to authenticated using (account_id = auth.uid());

create table public.accounts (
  id uuid primary key,
  owner_id uuid not null
);
create table public.notes (
  id uuid primary key,
  account_id uuid not null references public.accounts(id)
);
alter table public.accounts enable row level security;

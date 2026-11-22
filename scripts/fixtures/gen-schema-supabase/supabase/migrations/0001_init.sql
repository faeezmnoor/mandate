-- profiles and posts
create table public.profiles (
  id uuid primary key,
  handle text not null unique
);

create table if not exists "public"."posts" (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title varchar(120) not null,
  body text /* dropped later */
);

alter table public.profiles enable row level security;

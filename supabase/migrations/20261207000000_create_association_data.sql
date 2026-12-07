create table if not exists public.association_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"members":[],"dues":[],"activities":[],"transactions":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.association_data enable row level security;
grant select, insert, update on public.association_data to authenticated;

drop policy if exists "Users can read their own association data" on public.association_data;
create policy "Users can read their own association data"
  on public.association_data for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own association data" on public.association_data;
create policy "Users can create their own association data"
  on public.association_data for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own association data" on public.association_data;
create policy "Users can update their own association data"
  on public.association_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'association_data'
  ) then
    alter publication supabase_realtime add table public.association_data;
  end if;
end
$$;

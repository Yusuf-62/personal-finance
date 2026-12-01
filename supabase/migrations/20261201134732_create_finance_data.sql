create table public.finance_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"accounts":[],"transactions":[],"allocations":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint finance_data_payload_shape check (
    jsonb_typeof(data) = 'object'
    and jsonb_typeof(data -> 'accounts') = 'array'
    and jsonb_typeof(data -> 'transactions') = 'array'
    and jsonb_typeof(data -> 'allocations') = 'array'
  )
);

alter table public.finance_data enable row level security;

revoke all on table public.finance_data from anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert, update on table public.finance_data to authenticated;

create policy finance_data_select_own
  on public.finance_data
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy finance_data_insert_own
  on public.finance_data
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy finance_data_update_own
  on public.finance_data
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';

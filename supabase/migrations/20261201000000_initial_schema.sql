-- Personal Finance Cloud initial schema
-- Supabase PostgreSQL
-- All monetary values are stored as integer Rupiah (no decimal places).

begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  account_type text not null check (account_type in ('bank', 'ewallet', 'cash', 'allocation')),
  opening_balance bigint not null default 0 check (opening_balance >= 0),
  note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounts_user_id_id_unique unique (user_id, id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  category_type text not null check (category_type in ('income', 'expense')),
  color text,
  icon text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint categories_user_id_id_type_unique unique (user_id, id, category_type)
);

create unique index categories_user_type_name_unique
  on public.categories (user_id, category_type, lower(name));

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid not null,
  category_id uuid,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0),
  transaction_date date not null default current_date,
  title text not null check (length(trim(title)) between 1 and 120),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_account_owner_fk
    foreign key (user_id, account_id)
    references public.accounts(user_id, id) on delete restrict,
  constraint transactions_category_type_fk
    foreign key (user_id, category_id, type)
    references public.categories(user_id, id, category_type) on delete restrict
);

create table public.account_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_account_id uuid not null,
  destination_account_id uuid not null,
  amount bigint not null check (amount > 0),
  transfer_date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  constraint account_transfers_different_accounts
    check (source_account_id <> destination_account_id),
  constraint account_transfers_source_owner_fk
    foreign key (user_id, source_account_id)
    references public.accounts(user_id, id) on delete restrict,
  constraint account_transfers_destination_owner_fk
    foreign key (user_id, destination_account_id)
    references public.accounts(user_id, id) on delete restrict
);

-- Query indexes for dashboard and account history.
create index accounts_user_active_idx on public.accounts(user_id, is_active);
create index transactions_user_date_idx on public.transactions(user_id, transaction_date desc);
create index transactions_account_date_idx on public.transactions(account_id, transaction_date desc);
create index transactions_category_idx on public.transactions(category_id) where category_id is not null;
create index transactions_user_account_idx on public.transactions(user_id, account_id);
create index transactions_user_category_type_idx
  on public.transactions(user_id, category_id, type)
  where category_id is not null;
create index account_transfers_user_date_idx on public.account_transfers(user_id, transfer_date desc);
create index account_transfers_source_idx on public.account_transfers(source_account_id, transfer_date desc);
create index account_transfers_destination_idx on public.account_transfers(destination_account_id, transfer_date desc);
create index transfers_user_source_idx on public.account_transfers(user_id, source_account_id);
create index transfers_user_destination_idx on public.account_transfers(user_id, destination_account_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger accounts_set_updated_at
before update on public.accounts
for each row execute function public.set_updated_at();

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

-- Automatically create a profile when an Auth user is registered.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), '')
    )
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Every exposed application table is protected by RLS.
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.account_transfers enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles
for update to authenticated using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy accounts_select_own on public.accounts
for select to authenticated using ((select auth.uid()) = user_id);
create policy accounts_insert_own on public.accounts
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy accounts_update_own on public.accounts
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy accounts_delete_own on public.accounts
for delete to authenticated using ((select auth.uid()) = user_id);

create policy categories_select_own on public.categories
for select to authenticated using ((select auth.uid()) = user_id);
create policy categories_insert_own on public.categories
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy categories_update_own on public.categories
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy categories_delete_own on public.categories
for delete to authenticated using ((select auth.uid()) = user_id);

create policy transactions_select_own on public.transactions
for select to authenticated using ((select auth.uid()) = user_id);
create policy transactions_insert_own on public.transactions
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy transactions_update_own on public.transactions
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy transactions_delete_own on public.transactions
for delete to authenticated using ((select auth.uid()) = user_id);

create policy account_transfers_select_own on public.account_transfers
for select to authenticated using ((select auth.uid()) = user_id);
create policy account_transfers_insert_own on public.account_transfers
for insert to authenticated with check ((select auth.uid()) = user_id);

-- Least-privilege grants: no access for unauthenticated users.
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert on public.account_transfers to authenticated;

revoke all on public.profiles, public.accounts, public.categories,
  public.transactions, public.account_transfers from anon;

-- Read-only computed balances. SECURITY INVOKER ensures underlying RLS applies.
create or replace view public.account_balances
with (security_invoker = true)
as
select
  a.id as account_id,
  a.user_id,
  a.name,
  a.account_type,
  a.opening_balance,
  a.is_active,
  a.opening_balance
    + coalesce(t.transaction_net, 0)
    + coalesce(x.transfer_net, 0) as current_balance
from public.accounts a
left join (
  select
    account_id,
    sum(case when type = 'income' then amount else -amount end)::bigint as transaction_net
  from public.transactions
  group by account_id
) t on t.account_id = a.id
left join (
  select
    account_id,
    sum(net_amount)::bigint as transfer_net
  from (
    select source_account_id as account_id, -amount as net_amount
    from public.account_transfers
    union all
    select destination_account_id as account_id, amount as net_amount
    from public.account_transfers
  ) movements
  group by account_id
) x on x.account_id = a.id;

grant select on public.account_balances to authenticated;
revoke all on public.account_balances from anon;

commit;

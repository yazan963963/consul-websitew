begin;
create table if not exists public.wholesale_customers (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  business_name text not null check (length(trim(business_name)) between 2 and 160),
  contact_name text not null check (length(trim(contact_name)) between 2 and 160),
  phone text not null check (length(phone) between 7 and 25),
  city text not null check (length(trim(city)) between 2 and 120),
  status text not null default 'pending' check (status in ('pending','approved','suspended')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.wholesale_customers enable row level security;
revoke all on public.wholesale_customers from anon,authenticated;
grant all on public.wholesale_customers to service_role;
create index if not exists wholesale_customers_status_created_idx on public.wholesale_customers(status,created_at desc);

-- Client metadata describes the application only. It never grants approval or
-- administrative roles. Customer rows are created atomically with Auth users.
create or replace function public.create_wholesale_customer()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'account_type' = 'wholesale_customer' then
    insert into public.wholesale_customers(id,email,business_name,contact_name,phone,city,status)
    values(new.id,new.email,trim(new.raw_user_meta_data->>'business_name'),trim(new.raw_user_meta_data->>'contact_name'),trim(new.raw_user_meta_data->>'phone'),trim(new.raw_user_meta_data->>'city'),'pending');
  end if;
  return new;
end;
$$;
revoke all on function public.create_wholesale_customer() from public,anon,authenticated;
drop trigger if exists auth_create_wholesale_customer on auth.users;
create trigger auth_create_wholesale_customer after insert on auth.users for each row execute function public.create_wholesale_customer();

create or replace function public.sync_wholesale_customer_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.wholesale_customers set email=new.email where id=new.id;
  return new;
end;
$$;
revoke all on function public.sync_wholesale_customer_email() from public,anon,authenticated;
drop trigger if exists auth_sync_wholesale_customer_email on auth.users;
create trigger auth_sync_wholesale_customer_email after update of email on auth.users for each row when (old.email is distinct from new.email) execute function public.sync_wholesale_customer_email();
commit;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  catalog_id uuid not null references public.catalogs(id) on delete restrict,
  model_code text not null unique check (length(trim(model_code)) > 0),
  name_ar text not null check (length(trim(name_ar)) > 0),
  name_en text not null default '',
  description_ar text not null default '',
  description_en text not null default '',
  sale_unit text not null check (sale_unit in ('piece','set','carton')),
  pieces_per_unit integer not null default 1 check (pieces_per_unit > 0),
  minimum_order integer not null default 1 check (minimum_order > 0),
  order_step integer not null default 1 check (order_step > 0),
  images text[] not null default '{}',
  inventory jsonb not null default '[]'::jsonb check (jsonb_typeof(inventory) = 'array'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists products_catalog_status_idx on public.products(catalog_id,status);
alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant all on public.products to service_role;

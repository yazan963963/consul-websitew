begin;
create table if not exists public.wholesale_orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  customer_id uuid not null references public.wholesale_customers(id),
  request_key uuid not null,
  status text not null default 'pending' check(status in ('pending','reviewing','quoted','completed','cancelled')),
  delivery jsonb not null,
  submission jsonb not null,
  items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(customer_id,request_key)
);
alter table public.wholesale_orders enable row level security;
revoke all on public.wholesale_orders from anon,authenticated;
grant all on public.wholesale_orders to service_role;
grant usage,select on sequence public.wholesale_orders_number_seq to service_role;
create index if not exists wholesale_orders_customer_created on public.wholesale_orders(customer_id,created_at desc);
create index if not exists wholesale_orders_status_created on public.wholesale_orders(status,created_at desc);

-- Execute only from the trusted server after verifying the customer's session.
-- Snapshot model/unit/name/color; never trust client pricing or reserve stock.
create or replace function public.submit_wholesale_order(p_customer uuid,p_key uuid,p_delivery jsonb,p_lines jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare result_id uuid; prior jsonb; line jsonb; product_row public.products%rowtype; amount integer; stock numeric; snapshot jsonb:='[]'::jsonb; seen text[]:='{}'; variant_key text;
begin
  perform 1 from public.wholesale_customers where id=p_customer and status='approved' for share;
  if not found then raise exception 'customer_not_approved'; end if;
  -- Serialize repeated clicks/retries for this customer and idempotency key.
  perform pg_advisory_xact_lock(hashtextextended(p_customer::text||p_key::text,0));
  select id,submission into result_id,prior from public.wholesale_orders where customer_id=p_customer and request_key=p_key;
  if result_id is not null then
    if prior<>jsonb_build_object('lines',p_lines,'delivery',p_delivery) then raise exception 'request_changed'; end if;
    return result_id;
  end if;
  if p_delivery is null or jsonb_typeof(p_delivery)<>'object' or length(p_delivery::text)>10000 then raise exception 'invalid_delivery'; end if;
  if jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines) not between 1 and 100 then raise exception 'invalid_lines'; end if;
  for line in select value from jsonb_array_elements(p_lines) loop
    if coalesce(line->>'quantity','') !~ '^[0-9]{1,7}$' then raise exception 'invalid_quantity'; end if;
    amount:=(line->>'quantity')::integer;
    select * into product_row from public.products where id=(line->>'productId')::uuid and status='published' for share;
    if not found then raise exception 'unavailable_selection'; end if;
    if amount<product_row.minimum_order or amount>1000000 or (amount-product_row.minimum_order)%product_row.order_step<>0 then raise exception 'invalid_quantity'; end if;
    variant_key:=product_row.id::text||':'||(line->>'color');
    if variant_key=any(seen) then raise exception 'duplicate_selection'; end if;
    seen:=array_append(seen,variant_key);
    select coalesce(sum(greatest((q.value #>> '{}')::numeric,0)),0) into stock
    from jsonb_array_elements(product_row.inventory) v
    cross join lateral jsonb_each(v->'quantities') q
    where v->>'color'=line->>'color';
    if stock<amount then raise exception 'unavailable_selection'; end if;
    snapshot:=snapshot||jsonb_build_array(jsonb_build_object('productId',product_row.id,'model',product_row.model_code,'nameAr',product_row.name_ar,'nameEn',product_row.name_en,'unit',product_row.sale_unit,'piecesPerUnit',product_row.pieces_per_unit,'color',line->>'color','quantity',amount));
  end loop;
  insert into public.wholesale_orders(customer_id,request_key,delivery,items,submission) values(p_customer,p_key,p_delivery,snapshot,jsonb_build_object('lines',p_lines,'delivery',p_delivery)) returning id into result_id;
  return result_id;
end;
$$;
revoke all on function public.submit_wholesale_order(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.submit_wholesale_order(uuid,uuid,jsonb,jsonb) to service_role;
commit;

-- SmartPour Supabase Database Schema
-- Run this in your Supabase SQL Editor

-- 1. Vendors
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_email text,
  created_at timestamptz default now()
);

-- 2. Users (link to Supabase auth users)
create table if not exists public.vendor_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, -- auth.users.id
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  role text not null default 'member', -- 'owner' | 'member'
  created_at timestamptz default now(),
  unique(user_id, vendor_id)
);

-- 3. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  name text not null,
  price_per_l numeric(10,2) not null,
  k_factor numeric(5,3) not null default 1.0,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

-- 4. Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  litres numeric(10,3) not null check (litres >= 0),
  price_per_l numeric(10,2) not null,
  amount numeric(10,2) generated always as (round(litres * price_per_l, 2)) stored,
  customer_email text,
  mode text not null, -- 'ondemand' | 'target' | 'preset'
  k_factor numeric(5,3) not null,
  flow_lpm numeric(6,3) not null,
  created_at timestamptz default now()
);

-- Create indexes for performance
create index if not exists idx_transactions_vendor_id on public.transactions(vendor_id);
create index if not exists idx_transactions_created_at on public.transactions(created_at);
create index if not exists idx_transactions_product_id on public.transactions(product_id);
create index if not exists idx_vendor_users_user_id on public.vendor_users(user_id);
create index if not exists idx_vendor_users_vendor_id on public.vendor_users(vendor_id);
create index if not exists idx_products_vendor_id on public.products(vendor_id);

-- Enable Row-Level Security
alter table public.vendors enable row level security;
alter table public.vendor_users enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;

-- RLS Policies for vendor_users
create policy "vendor_users select"
on public.vendor_users for select
using (auth.uid() = user_id);

-- RLS Policies for transactions
create policy "vendor read transactions"
on public.transactions for select
using (
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

create policy "vendor insert transactions"
on public.transactions for insert
with check (
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

-- RLS Policies for products
create policy "vendor read products"
on public.products for select
using (
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

create policy "vendor insert products"
on public.products for insert
with check (
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

-- RLS Policies for vendors
create policy "vendor read vendors"
on public.vendors for select
using (
  id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

-- Dashboard KPIs function
create or replace function public.dashboard_kpis(p_vendor_id uuid, p_start_date timestamptz default null, p_end_date timestamptz default null)
returns table(
  total_l numeric,
  total_revenue numeric,
  tx_count bigint,
  avg_l_per_tx numeric
) language sql stable security definer as $$
  select
    coalesce(sum(litres), 0) as total_l,
    coalesce(sum(amount), 0) as total_revenue,
    count(*) as tx_count,
    case when count(*) = 0 then 0 else sum(litres) / count(*) end as avg_l_per_tx
  from public.transactions
  where vendor_id = p_vendor_id
    and (p_start_date is null or created_at >= p_start_date)
    and (p_end_date is null or created_at <= p_end_date);
$$;

-- Series by day function
create or replace function public.series_by_day(p_vendor_id uuid, p_start_date timestamptz default null, p_end_date timestamptz default null)
returns table(dt date, litres numeric, revenue numeric)
language sql stable security definer as $$
  select
    date(created_at) as dt,
    sum(litres) as litres,
    sum(amount) as revenue
  from public.transactions
  where vendor_id = p_vendor_id
    and (p_start_date is null or created_at >= p_start_date)
    and (p_end_date is null or created_at <= p_end_date)
  group by 1
  order by 1;
$$;

-- Litres by product function
create or replace function public.litres_by_product(p_vendor_id uuid, p_start_date timestamptz default null, p_end_date timestamptz default null)
returns table(product_name text, total_litres numeric, tx_count bigint)
language sql stable security definer as $$
  select
    product_name,
    sum(litres) as total_litres,
    count(*) as tx_count
  from public.transactions
  where vendor_id = p_vendor_id
    and (p_start_date is null or created_at >= p_start_date)
    and (p_end_date is null or created_at <= p_end_date)
  group by product_name
  order by total_litres desc;
$$;

-- Insert default vendor for demo (optional - remove in production)
-- This allows the app to work without auth for demo purposes
-- In production, you'll want to set up proper auth and vendor creation
insert into public.vendors (id, name, contact_email) 
values ('00000000-0000-0000-0000-000000000001', 'Demo Vendor', 'demo@smartpour.com')
on conflict do nothing;

-- Insert default products for demo vendor
insert into public.products (vendor_id, name, price_per_l, k_factor) values
  ('00000000-0000-0000-0000-000000000001', 'Purified Water', 0.50, 1.0),
  ('00000000-0000-0000-0000-000000000001', 'Eco Detergent', 3.50, 1.2),
  ('00000000-0000-0000-0000-000000000001', 'Organic Shampoo', 5.00, 1.1),
  ('00000000-0000-0000-0000-000000000001', 'Natural Conditioner', 5.50, 1.1),
  ('00000000-0000-0000-0000-000000000001', 'Liquid Soap', 2.50, 1.15)
on conflict do nothing;


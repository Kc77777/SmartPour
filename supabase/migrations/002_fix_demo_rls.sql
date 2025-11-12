-- Fix RLS policies to allow demo vendor access without authentication
-- This is for development/demo purposes only
-- In production, remove these policies and use proper authentication

-- Drop existing restrictive policies for demo vendor
drop policy if exists "vendor read transactions" on public.transactions;
drop policy if exists "vendor insert transactions" on public.transactions;
drop policy if exists "vendor read products" on public.products;
drop policy if exists "vendor read vendors" on public.vendors;

-- New policy: Allow reading transactions for demo vendor OR authenticated users
create policy "vendor read transactions"
on public.transactions for select
using (
  -- Allow demo vendor (for development)
  vendor_id = '00000000-0000-0000-0000-000000000001'
  OR
  -- Allow authenticated users for their vendors
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

-- New policy: Allow inserting transactions for demo vendor OR authenticated users
create policy "vendor insert transactions"
on public.transactions for insert
with check (
  -- Allow demo vendor (for development)
  vendor_id = '00000000-0000-0000-0000-000000000001'
  OR
  -- Allow authenticated users for their vendors
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

-- New policy: Allow reading products for demo vendor OR authenticated users
create policy "vendor read products"
on public.products for select
using (
  -- Allow demo vendor (for development)
  vendor_id = '00000000-0000-0000-0000-000000000001'
  OR
  -- Allow authenticated users for their vendors
  vendor_id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);

-- New policy: Allow reading vendors for demo vendor OR authenticated users
create policy "vendor read vendors"
on public.vendors for select
using (
  -- Allow demo vendor (for development)
  id = '00000000-0000-0000-0000-000000000001'
  OR
  -- Allow authenticated users for their vendors
  id in (
    select vendor_id from public.vendor_users vu
    where vu.user_id = auth.uid()
  )
);


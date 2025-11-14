-- Fix RLS policies to allow demo vendor transactions without authentication
-- Run this in your Supabase SQL Editor

-- Drop existing insert policy for transactions
drop policy if exists "vendor insert transactions" on public.transactions;

-- Create new insert policy that allows:
-- 1. Authenticated users inserting for their vendor
-- 2. Demo vendor (00000000-0000-0000-0000-000000000001) for unauthenticated users
create policy "vendor insert transactions"
on public.transactions for insert
with check (
  -- Allow if user is authenticated and vendor is theirs
  (
    auth.uid() is not null
    and vendor_id in (
      select vendor_id from public.vendor_users vu
      where vu.user_id = auth.uid()
    )
  )
  -- OR allow demo vendor for unauthenticated users (for development/demo)
  or (
    auth.uid() is null
    and vendor_id = '00000000-0000-0000-0000-000000000001'
  )
);

-- Also fix select policies to allow reading demo vendor data when unauthenticated
drop policy if exists "vendor read transactions" on public.transactions;

create policy "vendor read transactions"
on public.transactions for select
using (
  -- Allow if user is authenticated and vendor is theirs
  (
    auth.uid() is not null
    and vendor_id in (
      select vendor_id from public.vendor_users vu
      where vu.user_id = auth.uid()
    )
  )
  -- OR allow demo vendor for unauthenticated users (for development/demo)
  or (
    auth.uid() is null
    and vendor_id = '00000000-0000-0000-0000-000000000001'
  )
);

-- Fix products read policy
drop policy if exists "vendor read products" on public.products;

create policy "vendor read products"
on public.products for select
using (
  -- Allow if user is authenticated and vendor is theirs
  (
    auth.uid() is not null
    and vendor_id in (
      select vendor_id from public.vendor_users vu
      where vu.user_id = auth.uid()
    )
  )
  -- OR allow demo vendor for unauthenticated users (for development/demo)
  or (
    auth.uid() is null
    and vendor_id = '00000000-0000-0000-0000-000000000001'
  )
);

-- Fix vendors read policy
drop policy if exists "vendor read vendors" on public.vendors;

create policy "vendor read vendors"
on public.vendors for select
using (
  -- Allow if user is authenticated and vendor is theirs
  (
    auth.uid() is not null
    and id in (
      select vendor_id from public.vendor_users vu
      where vu.user_id = auth.uid()
    )
  )
  -- OR allow demo vendor for unauthenticated users (for development/demo)
  or (
    auth.uid() is null
    and id = '00000000-0000-0000-0000-000000000001'
  )
);


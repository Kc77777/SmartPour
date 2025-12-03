-- Add manufacturer fields to products table
-- Run this in your Supabase SQL Editor

-- Add manufacturer_name and manufacturer_location columns to products
alter table public.products
  add column if not exists manufacturer_name text,
  add column if not exists manufacturer_location text;

-- Update existing demo products with manufacturer information
update public.products
set manufacturer_name = 'XYZ Cleaning Co.',
    manufacturer_location = 'Sydney, Australia'
where vendor_id = '00000000-0000-0000-0000-000000000001'
  and name = 'Eco Detergent';

update public.products
set manufacturer_name = 'Pure Water Solutions',
    manufacturer_location = 'Melbourne, Australia'
where vendor_id = '00000000-0000-0000-0000-000000000001'
  and name = 'Purified Water';

update public.products
set manufacturer_name = 'Natural Care Products',
    manufacturer_location = 'Brisbane, Australia'
where vendor_id = '00000000-0000-0000-0000-000000000001'
  and name in ('Organic Shampoo', 'Natural Conditioner', 'Liquid Soap');


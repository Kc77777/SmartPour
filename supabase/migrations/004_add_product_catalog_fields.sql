-- Add product catalog fields (category, type, variation, supplier, SKU, concentrate)
-- Run this in your Supabase SQL Editor

-- Add new columns to products table
alter table public.products
  add column if not exists product_category text,
  add column if not exists product_type text,
  add column if not exists product_variation text,
  add column if not exists supplier text,
  add column if not exists supplier_acronym text,
  add column if not exists sku text,
  add column if not exists product_concentrate boolean default false;

-- Delete old demo products
delete from public.products where vendor_id = '00000000-0000-0000-0000-000000000001';

-- Insert real products based on client's actual catalog data
insert into public.products (
  vendor_id, 
  name, 
  price_per_l, 
  k_factor, 
  manufacturer_name,
  product_category,
  product_type,
  product_variation,
  supplier,
  supplier_acronym,
  sku,
  product_concentrate
) values
-- HOUSEHOLD PRODUCTS
-- All-purpose
('00000000-0000-0000-0000-000000000001', 'All-purpose Cleaner', 3.25, 1.20, 'WA Chemical', 'Household', 'All-purpose', null, 'WA Chemical', 'WAC', 'CLQ-MC1-20L', true),
('00000000-0000-0000-0000-000000000001', 'All-purpose Cleaner', 3.25, 1.20, 'WA Chemical', 'Household', 'All-purpose', null, 'WA Chemical', 'WAC', 'CLQ-MC1-20L', true),

-- Bathroom
('00000000-0000-0000-0000-000000000001', 'Bathroom Cleaner', 3.25, 1.20, 'WA Chemical', 'Household', 'Bathroom', 'M&SS', 'WA Chemical', 'WAC', 'CLQ-MS2-20L', true),

-- Car Wash
('00000000-0000-0000-0000-000000000001', 'Car Wash', 4.00, 1.25, 'Midland Chemical', 'Household', 'Car Wash', null, 'Midland Chemical', 'MC', 'CW15R10', true),

-- Dish
('00000000-0000-0000-0000-000000000001', 'Dish', 2.50, 1.15, 'Midland Chemical', 'Household', 'Dish', 'Non perfumed', 'Midland Chemical', 'MC', 'DWNP15R20', true),
('00000000-0000-0000-0000-000000000001', 'Dish', 2.50, 1.15, 'EnviroSafe Solutions', 'Household', 'Dish', 'Green', 'EnviroSafe Solutions', 'EVS', 'EVS-HAND-DISH-20L', true),

-- Dish Machine Rinse
('00000000-0000-0000-0000-000000000001', 'Dish Machine Rinse', 2.80, 1.20, 'WA Chemical', 'Household', 'Dish_Machine_Rinse', 'RinsePro', 'WA Chemical', 'WAC', 'CLQ-RP1-20L', false),

-- Disinfectant
('00000000-0000-0000-0000-000000000001', 'Disinfectant', 4.50, 1.25, 'WA Chemical', 'Household', 'Disinfectant', 'Forest Fresh', 'WA Chemical', 'WAC', 'CLQ-SD2FF-20L', true),

-- Floor
('00000000-0000-0000-0000-000000000001', 'Floor Cleaner', 3.00, 1.20, 'WA Chemical', 'Household', 'Floor', 'Pine', 'WA Chemical', 'WAC', 'CLQ-FC2-20L', true),

-- Glass
('00000000-0000-0000-0000-000000000001', 'Glass Cleaner', 2.75, 1.15, 'Midland Chemical', 'Household', 'Glass', 'No Ammonia', 'Midland Chemical', 'MC', 'SSNA15R10', false),

-- Laundry liquid
('00000000-0000-0000-0000-000000000001', 'Laundry Liquid', 3.50, 1.25, 'EnviroSafe Solutions', 'Household', 'Laundry liquid', 'Hard water', 'EnviroSafe Solutions', 'EVS', 'EVS-HW-LIQ-20L', true),
('00000000-0000-0000-0000-000000000001', 'Laundry Liquid', 3.50, 1.25, 'Midland Chemical', 'Household', 'Laundry liquid', 'Non perfumed', 'Midland Chemical', 'MC', 'LLNP15R20', false),

-- Laundry softener
('00000000-0000-0000-0000-000000000001', 'Laundry Softener', 4.00, 1.25, 'Midland Chemical', 'Household', 'Laundry softener', 'Non perfumed', 'Midland Chemical', 'MC', 'FSNP15R20', false),

-- Laundry wool wash
('00000000-0000-0000-0000-000000000001', 'Laundry Wool Wash', 5.00, 1.30, 'Midland Chemical', 'Household', 'Laundry wool wash', 'Eucalyptus', 'Midland Chemical', 'MC', 'WWL15R10', false),

-- Pet wash
('00000000-0000-0000-0000-000000000001', 'Pet Wash', 5.00, 1.30, 'Midland Chemical', 'Household', 'Pet wash', 'Almond/TT/Euc', 'Midland Chemical', 'MC', 'PW15R10', true),

-- Vinegar
('00000000-0000-0000-0000-000000000001', 'Vinegar', 3.00, 1.20, 'Midland Chemical', 'Household', 'Vinegar', '4% spirit', 'Midland Chemical', 'MC', 'VINE415', false),

-- Water Distilled
('00000000-0000-0000-0000-000000000001', 'Distilled Water', 1.00, 1.00, 'Midland Chemical', 'Household', 'Water_Distilled', 'Distilled', 'Midland Chemical', 'MC', 'PW15R10', false),

-- PERSONAL CARE PRODUCTS
-- Body Lotion
('00000000-0000-0000-0000-000000000001', 'Body Lotion', 6.50, 1.35, 'Range Products', 'Personal', 'Body Lotion', 'Almond base', 'Range Products', 'RP', '5ALMBC20', false),

-- Body Wash
('00000000-0000-0000-0000-000000000001', 'Body Wash', 4.50, 1.25, 'EnviroCare Earth', 'Personal', 'Body Wash', 'Citrus Verbena', 'EnviroCare Earth', 'ECE', 'EN/BW15', false),
('00000000-0000-0000-0000-000000000001', 'Body Wash', 4.75, 1.25, 'Midland Chemical', 'Personal', 'Body Wash', 'Rosemary', 'Midland Chemical', 'MC', 'HON-BW2-20', false),

-- Bubble Bath
('00000000-0000-0000-0000-000000000001', 'Bubble Bath', 5.50, 1.30, 'Midland Chemical', 'Personal', 'Bubble Bath', 'Green Apple', 'Midland Chemical', 'MC', 'BBGA15R10', false),
('00000000-0000-0000-0000-000000000001', 'Bubble Bath', 5.50, 1.30, 'Midland Chemical', 'Personal', 'Bubble Bath', 'Herbal', 'Midland Chemical', 'MC', 'BBH15R10', false),
('00000000-0000-0000-0000-000000000001', 'Bubble Bath', 5.50, 1.30, 'Midland Chemical', 'Personal', 'Bubble Bath', 'Lavender', 'Midland Chemical', 'MC', 'BBL15R10', false),
('00000000-0000-0000-0000-000000000001', 'Bubble Bath', 5.50, 1.30, 'Midland Chemical', 'Personal', 'Bubble Bath', 'Non perfumed', 'Midland Chemical', 'MC', 'BBNP15R10', false),
('00000000-0000-0000-0000-000000000001', 'Bubble Bath', 5.50, 1.30, 'Midland Chemical', 'Personal', 'Bubble Bath', 'Peach', 'Midland Chemical', 'MC', 'BBP15R10', false),

-- Conditioner
('00000000-0000-0000-0000-000000000001', 'Conditioner', 5.75, 1.30, 'Range Products', 'Personal', 'Conditioner', 'No Colour/fragrance', 'Range Products', 'RP', '5CONDSP20', false),
('00000000-0000-0000-0000-000000000001', 'Conditioner', 5.75, 1.30, 'EnviroCare Earth', 'Personal', 'Conditioner', 'No Silicone', 'EnviroCare Earth', 'ECE', 'EN/HC15', false),

-- Hand Wash
('00000000-0000-0000-0000-000000000001', 'Hand Wash', 3.50, 1.20, 'WA Chemical', 'Personal', 'Hand Wash', 'Ylang Ylang', 'WA Chemical', 'WAC', 'CLQ-HW1Y-20', false),
('00000000-0000-0000-0000-000000000001', 'Hand Wash', 3.50, 1.20, 'Fifoam', 'Personal', 'Hand Wash', 'FiFoam', 'Fifoam', 'FF', 'FFLAV19', true),
('00000000-0000-0000-0000-000000000001', 'Hand Wash', 3.50, 1.20, 'Fifoam', 'Personal', 'Hand Wash', 'FiFoam_Lav', 'Fifoam', 'FF', 'FFLAVP', false),
('00000000-0000-0000-0000-000000000001', 'Hand Wash', 3.50, 1.20, 'Fifoam', 'Personal', 'Hand Wash', 'FiFoam_SM', 'Fifoam', 'FF', 'FFSM19', true),
('00000000-0000-0000-0000-000000000001', 'Hand Wash', 3.50, 1.20, 'Fifoam', 'Personal', 'Hand Wash', 'FiFoam_SM', 'Fifoam', 'FF', 'FFSMP', false),
('00000000-0000-0000-0000-000000000001', 'Hand Wash', 3.50, 1.20, 'Midland Chemical', 'Personal', 'Hand Wash', 'Citrus & Green Tea', 'Midland Chemical', 'MC', 'SOTP15R10', false),

-- Shampoo
('00000000-0000-0000-0000-000000000001', 'Shampoo', 5.50, 1.30, 'Range Products', 'Personal', 'Shampoo', 'No Colour/fragrance', 'Range Products', 'RP', '5SHAMSP20', false),
('00000000-0000-0000-0000-000000000001', 'Shampoo', 5.50, 1.30, 'EnviroCare Earth', 'Personal', 'Shampoo', 'No Silicone', 'EnviroCare Earth', 'ECE', 'EN/SR15', false),

-- FOOD PRODUCTS
-- Honey
('00000000-0000-0000-0000-000000000001', 'Honey', 15.00, 1.60, 'Trevor Freeman', 'Food', 'Honey', 'Raw', 'Trevor Freeman', 'TF', 'TFHON1', false),

-- Oil
('00000000-0000-0000-0000-000000000001', 'Extra Virgin Olive Oil', 12.00, 1.50, 'Franklin River Oil Company', 'Food', 'Oil', 'EVOO', 'Franklin River Oil Company', 'FROC', 'W005', false);

-- Create indexes for better query performance
create index if not exists idx_products_category on public.products(product_category);
create index if not exists idx_products_type on public.products(product_type);
create index if not exists idx_products_supplier on public.products(supplier);
create index if not exists idx_products_sku on public.products(sku);

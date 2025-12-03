# Product Catalog Setup Guide

## Overview

The product catalog has been updated with real products based on client specifications. The new migration adds comprehensive product information including categories, types, variations, and suppliers.

## New Migration: `004_add_product_catalog_fields.sql`

### New Fields Added to Products Table:
- `product_category`: BYOC, Miscellaneous, Food, Household, Personal
- `product_type`: All-purpose, Bathroom, Body Lotion, Body Wash, etc.
- `product_variation`: 4% spirit, Almond base, Citrus & Green Tea, etc.
- `supplier`: Full supplier name (e.g., "EnviroCare Earth")
- `supplier_acronym`: Short code (e.g., "ECE")

### Products Added:
- **35+ real products** covering all categories
- Products are organized by:
  - Household: Dish products, Laundry, All-purpose cleaners, Floor, Glass, Disinfectant
  - Personal: Shampoo, Conditioner, Body Wash, Body Lotion, Hand Wash, Sanitiser, Bathroom, Bubble Bath
  - Food: Oils (EVOO), Vinegar, Honey
  - BYOC: BYOC variants of popular products
  - Miscellaneous: Car Wash, Pet Wash, Distilled Water, Other Non-liquid

### Suppliers Included:
1. **EnviroCare Earth (ECE)**: Household cleaners, personal care
2. **EnviroSafe Solutions (EVS)**: Laundry products
3. **Midland Chemical (MC)**: Personal care products
4. **Range Products (RP)**: Dish products
5. **Fifoam (FF)**: Car wash
6. **Franklin River Oil Company (FROC)**: Oils
7. **WA Chemical (WAC)**: Vinegar, Distilled Water
8. **Trevor Freeman (TF)**: Honey
9. **Aussie Candle Supplies (ACS)**: Other non-liquid products

## How to Apply

### Step 1: Run the Migration

1. Go to Supabase Dashboard → **SQL Editor**
2. Open `supabase/migrations/004_add_product_catalog_fields.sql`
3. Copy the entire SQL content
4. Paste into SQL Editor
5. Click **Run**

### Step 2: Verify Products

1. Go to **Table Editor** → `products` table
2. You should see 35+ products with:
   - Product names (e.g., "Dish RinsePro", "Shampoo", "Extra Virgin Olive Oil")
   - Categories (Household, Personal, Food, BYOC, Miscellaneous)
   - Types (Shampoo, Conditioner, Dish, Laundry liquid, etc.)
   - Variations (No Silicone, Lavender, Green Apple, etc.)
   - Suppliers (EnviroCare Earth, Midland Chemical, etc.)
   - Supplier acronyms (ECE, MC, etc.)

### Step 3: Update Frontend (Already Done)

The frontend has been updated to:
- ✅ Fetch all new product fields
- ✅ Map them to TypeScript types
- ✅ Display manufacturer/supplier in receipts
- ✅ Support all catalog fields in Product interface

## Product Examples

### Household Products:
- **Dish RinsePro** - Household / Dish / RinsePro / Range Products (RP) - $2.50/L
- **Laundry Liquid** - Household / Laundry liquid / Green / EnviroSafe Solutions (EVS) - $3.50/L
- **All Purpose Cleaner** - Household / All-purpose / Green Apple / EnviroCare Earth (ECE) - $3.25/L

### Personal Care:
- **Shampoo** - Personal / Shampoo / No Silicone / Midland Chemical (MC) - $5.50/L
- **Conditioner** - Personal / Conditioner / No Silicone / Midland Chemical (MC) - $5.75/L
- **Body Wash** - Personal / Body Wash / Citrus Verbena / Midland Chemical (MC) - $4.50/L

### Food Products:
- **Extra Virgin Olive Oil** - Food / Oil / EVOO / Franklin River Oil Company (FROC) - $12.00/L
- **Vinegar** - Food / Vinegar / Raw / WA Chemical (WAC) - $3.00/L
- **Honey** - Food / Honey / Raw / Trevor Freeman (TF) - $15.00/L

### BYOC Products:
- **BYOC Shampoo** - BYOC / Shampoo / No Silicone / Midland Chemical (MC) - $5.25/L
- **BYOC Conditioner** - BYOC / Conditioner / No Silicone / Midland Chemical (MC) - $5.50/L

## Product Display in App

Products are now sorted by:
1. `product_category` (BYOC, Food, Household, Miscellaneous, Personal)
2. `product_type` (within each category)
3. `name` (alphabetically)

When selecting a product in the Simulator, you'll see:
- Product name (e.g., "Shampoo")
- Price per litre (e.g., "$5.50/L")
- Category, type, variation, and supplier are stored but displayed in receipts

## Receipt Display

Receipts show:
- Product name
- Manufacturer/Supplier: "[Supplier Name]" (e.g., "Manufacturer: Midland Chemical")
- All other transaction details

## Next Steps

1. ✅ Run migration `004_add_product_catalog_fields.sql`
2. ✅ Verify products appear in app
3. Test transaction creation with new products
4. Verify receipts show supplier information correctly

## Notes

- Old demo products (Purified Water, Eco Detergent, etc.) are **deleted** by this migration
- New products are pre-populated for demo vendor (`00000000-0000-0000-0000-000000000001`)
- Products are active by default (`is_active = true`)
- Prices are set as per typical retail pricing (adjust if needed)


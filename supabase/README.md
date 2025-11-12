# Supabase Database Setup

## Quick Start

1. Create a Supabase project at https://supabase.com
2. Go to SQL Editor in your Supabase dashboard
3. Run the migration file: `supabase/migrations/001_initial_schema.sql`
4. Copy your Supabase URL and anon key from Settings > API
5. Add them to your `.env` file (see `.env.example`)

## Database Schema

### Tables
- **vendors** - Vendor information
- **vendor_users** - Links Supabase auth users to vendors
- **products** - Products available for each vendor
- **transactions** - All pour transactions

### Security
- Row-Level Security (RLS) is enabled on all tables
- Users can only see/modify data for their assigned vendor
- Policies automatically filter data based on `auth.uid()`

### Functions
- `dashboard_kpis(p_vendor_id, p_start_date, p_end_date)` - Get KPI metrics
- `series_by_day(p_vendor_id, p_start_date, p_end_date)` - Get daily time series
- `litres_by_product(p_vendor_id, p_start_date, p_end_date)` - Get product breakdown

## For Demo/Development

The migration includes a default demo vendor and products so you can test without setting up auth first.

## For Production

1. Remove the demo vendor/product inserts
2. Set up Supabase Auth
3. Create vendors and link users via `vendor_users` table
4. Use proper authentication in your app

## Environment Variables

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

## Testing RLS

To test that RLS works:
1. Create a test user in Supabase Auth
2. Create a vendor
3. Link user to vendor in `vendor_users` table
4. Login as that user - they should only see their vendor's data


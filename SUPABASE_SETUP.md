# Supabase Integration Guide

## Quick Setup

### 1. Create Supabase Project

1. Go to https://supabase.com and create an account
2. Create a new project
3. Wait for the project to be ready (takes ~2 minutes)

### 2. Run Database Migration

1. Go to SQL Editor in your Supabase dashboard
2. Open the file: `supabase/migrations/001_initial_schema.sql`
3. Copy and paste the entire SQL into the SQL Editor
4. Click "Run" to execute the migration
5. Verify tables were created in the Table Editor

### 3. Get API Keys

1. Go to Settings > API in your Supabase dashboard
2. Copy the following:
   - **Project URL** (e.g., `https://abcdefghijklmnop.supabase.co`)
   - **anon/public key** (starts with `eyJhbGci...`)

### 4. Configure Environment Variables

1. Create a `.env` file in the project root (copy from `.env.example`)
2. Add your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

3. Restart your dev server: `npm run dev`

### 5. Test the Integration

1. Start the app and go to the Simulator
2. Create a transaction
3. Check the Dashboard - it should show the transaction
4. Check Supabase Table Editor - you should see the transaction in the `transactions` table

## Features

### ✅ What's Working

- **Database Schema**: Vendors, Products, Transactions tables
- **Row-Level Security**: Automatic data isolation per vendor
- **Transaction Saving**: Transactions are saved to Supabase
- **Real-time Updates**: Dashboard updates in real-time when new transactions are created
- **KPIs**: Dashboard KPIs are calculated using Supabase functions
- **Charts**: Charts use Supabase data for better performance
- **Product Management**: Products are loaded from Supabase
- **Fallback Mode**: App works without Supabase (uses local state)

### 🔄 How It Works

1. **Simulator**: When a transaction is created, it's saved to both local state (for immediate UI) and Supabase (for persistence)
2. **Dashboard**: Loads data from Supabase using database functions for KPIs and charts
3. **Real-time**: Uses Supabase real-time subscriptions to update the dashboard when new transactions are created
4. **Fallback**: If Supabase is not configured, the app uses local state (Zustand store)

## Database Functions

The migration creates three database functions:

1. **dashboard_kpis**: Returns total volume, revenue, transaction count, and average litres per transaction
2. **series_by_day**: Returns daily time series data for charts
3. **litres_by_product**: Returns product breakdown with litres and transaction counts

## Security

- **Row-Level Security (RLS)**: Enabled on all tables
- **Policies**: Users can only see/modify data for their assigned vendor
- **Auth Ready**: Schema supports Supabase Auth (user_id links to vendor_users)

## Demo Mode

The migration includes a default demo vendor and products so you can test without setting up auth:

- Vendor ID: `00000000-0000-0000-0000-000000000001`
- Products: Water, Detergent, Shampoo, Conditioner, Soap

## Production Setup

For production:

1. Remove demo vendor/products from migration
2. Set up Supabase Auth
3. Create vendors and link users via `vendor_users` table
4. Use proper authentication in your app
5. Update `getCurrentVendorId()` to use actual auth user

## Troubleshooting

### Transactions not showing in Dashboard

- Check browser console for errors
- Verify Supabase credentials in `.env`
- Check Supabase Table Editor to see if transactions are being saved
- Verify RLS policies are set up correctly

### Real-time not working

- Check Supabase project status (should be active)
- Verify real-time is enabled in Supabase dashboard
- Check browser console for subscription errors

### Products not loading

- Verify products exist in Supabase `products` table
- Check vendor_id matches your current vendor
- Verify RLS policies allow reading products

## Next Steps

1. **Email Receipts**: Set up Supabase Edge Function for sending emails
2. **Auth**: Implement Supabase Auth for multi-user support
3. **Payments**: Integrate Stripe for payment processing
4. **Reports**: Add more advanced reporting using SQL queries
5. **Analytics**: Add more charts and metrics using Supabase functions


# Troubleshooting Guide

## Issue: Transactions Not Saving to Supabase Database

### Symptoms
- Transactions are created locally but don't appear in Supabase database
- Console shows error messages about RLS policies
- Alert message appears: "Transaction was created locally but failed to save to database"

### Root Cause
The Row-Level Security (RLS) policies require authentication, but the app uses a demo vendor ID without authentication. This blocks database inserts.

### Solution

**Run the RLS fix migration:**

1. Open your Supabase dashboard
2. Go to **SQL Editor**
3. Open the file: `supabase/migrations/002_fix_demo_rls.sql`
4. Copy and paste the entire SQL into the SQL Editor
5. Click **Run** to execute the migration

This will update the RLS policies to allow:
- Authenticated users to insert/read their own vendor's data
- Unauthenticated users to insert/read the demo vendor's data (for development)

### Verify the Fix

1. Open browser console (F12)
2. Run a pour transaction
3. Stop the pour to create a transaction
4. Check console for: `✅ Transaction saved to Supabase: [transaction-id]`
5. Check Supabase **Table Editor** - you should see the transaction in the `transactions` table

### Alternative: Check Browser Console

If you're still having issues, check the browser console for specific error messages:

- **Error: "new row violates row-level security policy"**
  → You need to run the RLS fix migration (above)

- **Error: "relation 'transactions' does not exist"**
  → The database schema hasn't been created. Run `supabase/migrations/001_initial_schema.sql`

- **Error: "JWT expired" or "Invalid API key"**
  → Check your `.env` file has the correct Supabase credentials

- **Error: "Failed to fetch" or network error**
  → Check your internet connection and Supabase project status

## Issue: Email Receipts Not Sending

### Symptoms
- Clicking "Email Receipt" shows error message
- Console shows: "Email service not set up"

### Root Cause
The email functionality requires a Supabase Edge Function to be created and deployed.

### Solution

See [EMAIL_SETUP.md](./EMAIL_SETUP.md) for detailed instructions on setting up email sending.

**Quick Summary:**
1. Install Supabase CLI: `npm install -g supabase`
2. Create Edge Function: `supabase functions new send-receipt-email`
3. Deploy the function (see EMAIL_SETUP.md for code)
4. Set up an email service (Resend, SendGrid, etc.)
5. Configure API key in Supabase Edge Functions secrets

### Temporary Workaround

For now, the app will continue to work without email. Transactions are saved locally and to the database. The email receipt feature just won't send actual emails until the Edge Function is set up.

## Issue: Dashboard Not Showing Data

### Symptoms
- Dashboard shows zeros or no data
- Transactions exist in database but don't appear in dashboard

### Solutions

1. **Check Date Filter**
   - Make sure the date range includes when your transactions were created
   - Try selecting "All time" to see all transactions

2. **Check Vendor ID**
   - Open browser console
   - You should see: "Loading products for vendor: 00000000-0000-0000-0000-000000000001"
   - If vendor ID is different, transactions might be saved under a different vendor

3. **Check Real-time Subscriptions**
   - Dashboard uses Supabase real-time subscriptions
   - If real-time is disabled in Supabase, refresh the dashboard manually
   - Check browser console for subscription errors

4. **Verify Database Functions**
   - Make sure you ran the complete migration including the database functions
   - Check Supabase dashboard > Database > Functions
   - Functions should exist: `dashboard_kpis`, `series_by_day`, `litres_by_product`

## General Debugging Tips

### 1. Check Browser Console
Open DevTools (F12) and check the Console tab for error messages. Look for:
- ✅ Success messages (green)
- ⚠️ Warning messages (yellow)
- ❌ Error messages (red)

### 2. Check Supabase Dashboard
- Go to **Table Editor** → `transactions` table
- See if transactions are being saved
- Check the `vendor_id` column matches: `00000000-0000-0000-0000-000000000001`

### 3. Verify Environment Variables
```bash
# Check .env file exists and has correct values
cat .env
```

Should show:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Restart Dev Server
After making changes to `.env` or database:
```bash
# Stop the server (Ctrl+C)
# Restart
npm run dev
```

### 5. Check Network Tab
In browser DevTools → Network tab:
- Look for requests to `your-project-id.supabase.co`
- Check if they're successful (status 200) or failing (status 400/500)
- Look at response messages for details

## Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| "Supabase not configured" | Missing `.env` file or env vars | Create `.env` file with Supabase credentials |
| "new row violates row-level security policy" | RLS blocking inserts | Run `002_fix_demo_rls.sql` migration |
| "Function not found" | Edge Function not deployed | Deploy Edge Function (see EMAIL_SETUP.md) |
| "JWT expired" | Invalid/expired API key | Check `.env` file has correct anon key |
| "relation does not exist" | Schema not created | Run `001_initial_schema.sql` migration |

## Still Having Issues?

1. Check all migrations have been run in Supabase
2. Verify your Supabase project is active (not paused)
3. Check Supabase dashboard for any service notifications
4. Try creating a new transaction and watching the console logs
5. Check the Network tab in DevTools for failed API requests


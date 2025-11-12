# Fixes Applied for Email Receipts and Supabase Data

## Issues Fixed

### 1. Email Receipts Not Sending

**Problem**: The email function was just a mock that only logged to console.

**Solution**: 
- Created email service (`src/lib/email.ts`) that calls a Supabase Edge Function
- Updated `ReceiptModal` to actually send emails via the Edge Function
- Added fallback to `mailto:` if email service is unavailable
- Added loading states and success/error messages

**Files Changed**:
- `src/lib/email.ts` (new file)
- `src/components/ReceiptModal.tsx` (updated)
- `src/components/ReceiptModal.css` (updated for status messages)
- `supabase/functions/send-receipt-email/index.ts` (new Edge Function)

### 2. Data Not Saving to Supabase

**Problem**: Row-Level Security (RLS) policies were blocking inserts because they required authentication, but the demo vendor works without auth.

**Solution**: 
- Created new migration (`002_fix_demo_rls.sql`) that allows unauthenticated access for the demo vendor
- Added better error logging to help debug transaction saves
- Enhanced transaction type to include `mode` field

**Files Changed**:
- `supabase/migrations/002_fix_demo_rls.sql` (new migration)
- `src/lib/transactions.ts` (better error logging)
- `src/types/index.ts` (added mode to Transaction type)
- `src/components/Simulator.tsx` (pass mode to transaction)
- `src/store/useTransactions.ts` (include mode in transactions)

## Setup Instructions

### Step 1: Run the New Database Migration

1. Go to your Supabase dashboard
2. Navigate to **SQL Editor**
3. Open the file: `supabase/migrations/002_fix_demo_rls.sql`
4. Copy and paste the entire SQL into the SQL Editor
5. Click **Run** to execute the migration
6. This will update the RLS policies to allow demo vendor access

### Step 2: Set Up Email Service (Optional but Recommended)

The email functionality uses Resend API. You have two options:

#### Option A: Set Up Resend (Recommended for Production)

1. Sign up for Resend at https://resend.com
2. Get your API key from Resend dashboard
3. In Supabase dashboard, go to **Settings > Edge Functions**
4. Add the following environment variables:
   - `RESEND_API_KEY`: Your Resend API key
   - `RESEND_FROM_EMAIL`: Your verified sender email (e.g., `receipts@yourdomain.com`)

5. Deploy the Edge Function:
   ```bash
   # Install Supabase CLI if you haven't
   npm install -g supabase
   
   # Login to Supabase
   supabase login
   
   # Link to your project
   supabase link --project-ref your-project-ref
   
   # Deploy the function
   supabase functions deploy send-receipt-email
   ```

#### Option B: Use Mailto Fallback (Works Immediately)

If you don't set up Resend, the app will automatically fall back to using `mailto:` links, which opens the user's default email client with the receipt details pre-filled. This works immediately without any setup.

### Step 3: Verify the Fixes

1. **Test Transaction Saving**:
   - Start the app: `npm run dev`
   - Go to Simulator
   - Create a transaction by pouring
   - Check browser console for logs (should show "Transaction saved successfully")
   - Check Supabase Table Editor - you should see the transaction in the `transactions` table

2. **Test Email Receipts**:
   - Create a transaction
   - Click "Email Receipt" in the receipt modal
   - If Resend is set up: You should see "Receipt sent successfully!"
   - If Resend is not set up: Your email client should open with the receipt details

## Troubleshooting

### Transactions Still Not Saving

1. **Check Browser Console**: Look for error messages when you create a transaction
2. **Verify Migration**: Make sure you ran `002_fix_demo_rls.sql` migration
3. **Check Supabase Logs**: Go to Supabase dashboard > Logs > Postgres Logs
4. **Verify .env File**: Make sure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set correctly
5. **Check RLS Policies**: In Supabase dashboard, go to Table Editor > transactions > Policies and verify the policies allow demo vendor

### Email Not Sending

1. **Check Edge Function**: Make sure the Edge Function is deployed
2. **Check Environment Variables**: Verify `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set in Supabase
3. **Check Browser Console**: Look for error messages when clicking "Email Receipt"
4. **Verify Resend Account**: Make sure your Resend account is active and you have credits
5. **Fallback Works**: Even if Resend fails, the mailto fallback should work

### Common Errors

**Error: "new row violates row-level security policy"**
- Solution: Run the `002_fix_demo_rls.sql` migration

**Error: "function send-receipt-email not found"**
- Solution: Deploy the Edge Function or the app will use mailto fallback

**Error: "RESEND_API_KEY is not configured"**
- Solution: Set up Resend API key in Supabase Edge Function environment variables, or use mailto fallback

## Next Steps

1. **Production Setup**: Remove demo vendor policies and set up proper authentication
2. **Email Domain**: Set up a custom domain for email sending (Resend supports this)
3. **Email Templates**: Customize the email template in the Edge Function
4. **Error Handling**: Add retry logic for failed email sends
5. **Email Queue**: Consider using a queue system for high-volume email sending

## Files Created/Modified

### New Files:
- `supabase/migrations/002_fix_demo_rls.sql` - RLS policy fixes
- `supabase/functions/send-receipt-email/index.ts` - Email Edge Function
- `src/lib/email.ts` - Email service client
- `FIXES_APPLIED.md` - This file

### Modified Files:
- `src/components/ReceiptModal.tsx` - Added email sending
- `src/components/ReceiptModal.css` - Added status message styles
- `src/lib/transactions.ts` - Better error logging
- `src/types/index.ts` - Added mode to Transaction type
- `src/components/Simulator.tsx` - Pass mode to transaction
- `src/store/useTransactions.ts` - Include mode in transactions


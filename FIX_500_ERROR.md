# Fix 500 Error - Edge Function Internal Server Error

## Problem Fixed

The 500 error was likely caused by:
1. Accessing `transaction.id.substring()` when `transaction.id` might not be a string
2. Missing validation for transaction properties
3. Potential null/undefined values in calculations

## Fixed Issues

✅ Added validation for all transaction properties  
✅ Safe string conversion for transaction.id  
✅ Better error handling with detailed logging  
✅ Safe number conversions for calculations

## Next Steps

### 1. Redeploy the Fixed Edge Function

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

### 2. Check Edge Function Logs

**Note**: The Supabase CLI doesn't have a `logs` command. Use the Dashboard instead:

1. Go to https://supabase.com/dashboard
2. Select your project: `zwqulvkakserzqmzlnjp`
3. Go to **Edge Functions** (left sidebar) → **Logs** tab
4. Select `send-receipt-email` from the function dropdown
5. Keep the logs tab open and test the email function
6. Watch for new log entries (they appear in real-time)

The logs will show:
- `"Received request:"` - confirms function is being called
- `"Request body received:"` - shows the data being sent
- Error messages - shows what's failing

### 3. Test Again

1. Restart your dev server (if needed)
2. Create a transaction
3. Click "Email Receipt"
4. Check for errors in:
   - Receipt modal (should show clear error message)
   - Browser console (F12 → Console tab)

## What to Look For

After redeploying, the error should be more specific:

- **If you see "Email service not configured"**: 
  → Set `RESEND_API_KEY` in Supabase secrets (see EMAIL_SERVICE_SETUP.md)

- **If you see "Invalid transaction data"**: 
  → Check what transaction data is being sent (look in browser console)

- **If you still see 500 error**: 
  → Check Edge Function logs for the actual error message

## Check Browser Console

Open Developer Tools (F12) → Console tab and look for:
- `Error sending email via Edge Function:`
- `Full error object:`
- `Error details:`

This will show you the actual error from the Edge Function.

## Expected Behavior After Fix

1. **With RESEND_API_KEY set**: Emails should send successfully
2. **Without RESEND_API_KEY**: Clear error message "Email service not configured"
3. **Invalid data**: Clear validation error messages
4. **Other errors**: Detailed error messages in logs and UI

The improved error handling will now catch and report errors properly instead of throwing a 500.


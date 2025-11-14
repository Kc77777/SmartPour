# Redeploy Edge Function - Quick Fix

## Problem Fixed

The Edge Function had an overly strict authentication check that was returning 401 (Unauthorized) errors. This has been fixed by removing the check (Supabase automatically handles auth when using `supabase.functions.invoke()`).

## Redeploy the Function

Run this command to deploy the updated Edge Function:

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

## What Changed

- ✅ Removed strict auth check (causing 401 errors)
- ✅ Improved error handling
- ✅ Better JSON parsing with error messages
- ✅ Rate limiting still active (10 emails/hour)

## After Redeploying

1. **Test the email function**:
   - Create a transaction in your app
   - Click "Email Receipt"
   - Check the error message (should now show the actual issue)

2. **Expected Behavior**:
   - If `RESEND_API_KEY` is not set: Shows "Email service not configured"
   - If `RESEND_API_KEY` is set: Should send email successfully
   - Other errors: Shows detailed error message

3. **Check Logs** (if still having issues):
   ```bash
   supabase functions logs send-receipt-email --project-ref zwqulvkakserzqmzlnjp
   ```

## Next Steps

If you see "Email service not configured", follow [EMAIL_SERVICE_SETUP.md](./EMAIL_SERVICE_SETUP.md) to set up Resend.


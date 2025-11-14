# Debug Email Error - Quick Guide

## Error: "Edge Function returned a non-2xx status code"

This error means the Edge Function is returning an error status (like 503, 400, 500, etc.). Here's how to find out what's actually wrong:

## Step 1: Check Browser Console

1. Open your browser's Developer Tools (F12)
2. Go to the **Console** tab
3. Click "Email Receipt" again
4. Look for error messages starting with:
   - `Error sending email via Edge Function:`
   - `Full error object:`
   - `Error details:`

## Step 2: Check the Error Details

The console will show you the actual error. Common errors:

### 503 Service Unavailable
**Cause**: `RESEND_API_KEY` not set in Supabase Edge Function secrets
**Fix**: Add `RESEND_API_KEY` to Supabase secrets (see EMAIL_SERVICE_SETUP.md)

### 429 Too Many Requests
**Cause**: Rate limit exceeded (10 emails/hour per IP)
**Fix**: Wait an hour or adjust rate limit in Edge Function

### 400 Bad Request
**Cause**: Missing transaction data or invalid email format
**Fix**: Check the console for details about what's missing

## Step 3: Check Edge Function Logs

```bash
supabase functions logs send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

Or in Supabase Dashboard:
1. Go to **Edge Functions** → **Logs**
2. Select `send-receipt-email`
3. Look for recent errors

## Step 4: Most Likely Issue

If you see **503 Service Unavailable**, it's almost certainly because `RESEND_API_KEY` is not set:

1. Go to Supabase Dashboard
2. **Settings** → **Edge Functions** → **Secrets**
3. Check if `RESEND_API_KEY` exists
4. If not, add it (see EMAIL_SERVICE_SETUP.md)

## Quick Fix

If the error shows "Email service not configured", follow these steps:

1. Sign up at https://resend.com (free)
2. Get your API key
3. Add to Supabase secrets:
   - Name: `RESEND_API_KEY`
   - Value: Your Resend API key (starts with `re_...`)
4. Test again

## Still Not Working?

1. **Check console logs** - Look for detailed error messages
2. **Verify Edge Function is deployed**:
   ```bash
   supabase functions list --project-ref zwqulvkakserzqmzlnjp
   ```
3. **Redeploy Edge Function**:
   ```bash
   supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
   ```
4. **Check Supabase project is active** (not paused)

The improved error handling will now show you the actual error message in the receipt modal instead of just "non-2xx status code".


# Edge Function Deployment Error - Troubleshooting

## Issue: 500 Error When Deploying

If you're getting a `500` error when trying to deploy the Edge Function, try these steps:

### Step 1: Check Supabase Dashboard Logs

1. Go to Supabase Dashboard → **Edge Functions** → **Logs**
2. Look for the `send-receipt-email` function
3. Check for any error messages or stack traces

### Step 2: Try Manual Deployment

Instead of using CLI, try deploying via Supabase Dashboard:

1. Go to Supabase Dashboard → **Edge Functions**
2. Click on `send-receipt-email`
3. Go to **Code** tab
4. Copy the entire contents of `supabase/functions/send-receipt-email/index.ts`
5. Paste and save directly in the Dashboard

### Step 3: Check Function Size

The function might be too large. Check:
- File size should be reasonable
- No extremely long template strings

### Step 4: Verify Deno Syntax

The function uses Deno/TypeScript. Make sure:
- All imports are valid Deno URLs
- Template strings are properly escaped
- No syntax errors

### Step 5: Deploy in Parts

If deployment still fails, try reverting to the previous working version and then make smaller incremental changes.

## Current Error

The 500 error might be:
- **Temporary Supabase server issue** - Try again in a few minutes
- **Function syntax error** - Check logs for specific error
- **File size/complexity** - Function might be too large

## Quick Workaround

If deployment keeps failing:

1. **Use Dashboard deployment** instead of CLI
2. **Copy/paste the code** directly in Supabase Dashboard
3. **Check Edge Function logs** in Dashboard for actual error message

The Edge Function code should be working - the 500 might be a temporary Supabase deployment issue.


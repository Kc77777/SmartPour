# Fix 500 Error When Sending Email Receipt

## The Problem

You're getting a `500` error with empty context when trying to send email receipts after adding manufacturer/supplier fields.

## Solution: Deploy via Dashboard

The CLI deployment is failing (likely a Supabase server issue). Deploy directly via the Dashboard instead:

### Step 1: Open Supabase Dashboard

1. Go to: https://supabase.com/dashboard
2. Select your project: `zwqulvkakserzqmzlnjp`

### Step 2: Open Edge Functions

1. Click **Edge Functions** in the left sidebar
2. Find `send-receipt-email` in the list
3. Click on it

### Step 3: Copy & Paste Code

1. Click the **Code** tab
2. Open `supabase/functions/send-receipt-email/index.ts` in your editor
3. Select ALL code (Cmd+A / Ctrl+A)
4. Copy it (Cmd+C / Ctrl+C)
5. Go back to Supabase Dashboard
6. Replace ALL the code in the Dashboard editor with your copied code
7. Click **Deploy** or **Save**

### Step 4: Check Logs

1. In the Edge Functions page, click the **Logs** tab
2. From the dropdown, select `send-receipt-email`
3. Try sending an email receipt from your app
4. Watch the logs in real-time to see any errors

## What to Look For in Logs

If you see errors like:
- `Cannot read property 'supplier' of undefined` → The transaction object is missing fields
- `Template string error` → There's a syntax issue with the HTML template
- `Resend API error` → Email service configuration issue

## Alternative: Check if Deployment Actually Worked

Sometimes the CLI shows an error but the function still deploys. Try:
1. Test sending an email receipt from your app
2. If it still fails, check the logs
3. The logs will show the actual error

## Quick Fix if Function is Already Deployed

If the function is deployed but still crashing:
1. Check Edge Function logs (see Step 4 above)
2. The logs will show exactly where it's failing
3. Share the error message from logs for help

The code has been updated with:
- ✅ Better error handling
- ✅ Detailed logging
- ✅ Safe field extraction with optional chaining
- ✅ Proper error responses

The 500 error is likely because the function wasn't properly deployed yet.


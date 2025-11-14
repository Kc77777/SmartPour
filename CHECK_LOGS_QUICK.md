# Quick Guide: Check Edge Function Logs

## The Problem

You're getting a 500 error with empty context. To debug, you need to check the Edge Function logs.

## Solution: Use Supabase Dashboard

The Supabase CLI doesn't have a `logs` command. Use the Dashboard instead:

### Step 1: Open Supabase Dashboard

1. Go to: https://supabase.com/dashboard
2. Click on your project: `zwqulvkakserzqmzlnjp`

### Step 2: Open Edge Function Logs

1. In the left sidebar, click **Edge Functions**
2. Click on the **Logs** tab at the top
3. From the **Function** dropdown, select `send-receipt-email`

### Step 3: Test and Watch

1. Keep the logs tab open in your browser
2. Go back to your app
3. Create a transaction and click "Email Receipt"
4. Go back to the logs tab immediately
5. You should see new log entries appear

### What You'll See in Logs

**If function is working:**
```
Received request: { method: 'POST', ... }
Request body received: {...}
Parsed request body: {...}
RESEND_API_KEY not configured (if not set)
```

**If there's an error:**
```
Edge Function error: [error details]
Error stack: [stack trace]
Error message: [specific error]
```

## After Checking Logs

### If you see "RESEND_API_KEY not configured":
→ Add the Resend API key in Supabase Dashboard:
   - Settings → Edge Functions → Secrets
   - Add: `RESEND_API_KEY` = your key

### If you see parsing errors:
→ The request data might be malformed. Check browser console for what's being sent.

### If you see other errors:
→ Share the error message from logs for help debugging.

## Pro Tip

Keep the Supabase Dashboard logs tab open while testing. Logs appear in real-time, so you can see exactly what happens when you click "Email Receipt".


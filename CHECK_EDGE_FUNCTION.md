# Check Edge Function Status

## Current Issue: Empty Context in Error

The error shows `"context": {}` which means the Edge Function might:
1. Not be deployed yet (or old version is still running)
2. Crashing before it can return a proper error response
3. Not properly handling the request

## Step 1: Verify Function is Deployed

Check if the function exists:

1. Go to Supabase Dashboard → Edge Functions
2. You should see `send-receipt-email` in the list

Or via CLI (if project is linked):
```bash
supabase functions list
```

Should show `send-receipt-email` in the list.

## Step 2: Redeploy the Function

Make sure you've deployed the latest version with all fixes:

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

**Important**: Wait for deployment to complete. You should see:
```
Deploying send-receipt-email...
Function deployed successfully!
```

## Step 3: Check Edge Function Logs

**Note**: The Supabase CLI doesn't have a `logs` command. Check logs through the Dashboard:

### Check Logs in Supabase Dashboard:

1. Go to https://supabase.com/dashboard
2. Select your project: `zwqulvkakserzqmzlnjp`
3. Go to **Edge Functions** (left sidebar)
4. Click on **Logs** tab
5. Select `send-receipt-email` from the function dropdown
6. Look for recent logs (they appear in real-time)

### What to Look For:

The logs will show:
- `"Received request:"` - confirms function is being called
- `"Request body received:"` - shows what data is being sent  
- `"Parsed request body:"` - shows parsed JSON
- Error messages - shows what's actually failing
- `"RESEND_API_KEY not configured"` - if email service not set up

## Step 4: Test and Watch Logs

1. Open Supabase Dashboard → Edge Functions → Logs
2. Select `send-receipt-email` function
3. Keep the logs tab open
4. In your app, click "Email Receipt"
5. Watch the logs for new entries (they appear instantly)

## Common Issues and Solutions

### Function Not Deployed
**Symptom**: Error shows old behavior or function not found  
**Fix**: Run the deploy command above

### Function Crashes on Start
**Symptom**: No logs, immediate 500 error  
**Fix**: Check for syntax errors in the function code

### Request Body Issues
**Symptom**: Logs show "Invalid JSON" or parsing errors  
**Fix**: Check what data is being sent from the frontend

### RESEND_API_KEY Not Set
**Symptom**: Logs show "RESEND_API_KEY not configured"  
**Fix**: Add the secret in Supabase Dashboard → Settings → Edge Functions → Secrets

## Expected Log Output

After redeploying, when you send an email, you should see logs like:

```
Received request: { method: 'POST', url: '...', ... }
Request body received: {"transaction":{...},"recipientEmail":"..."}
Parsed request body: {...}
RESEND_API_KEY not configured (if not set)
OR
Email sent successfully: { messageId: '...', ... }
```

If you see errors, they'll be logged with details.

## Next Steps

1. **Redeploy the function** (if not done already)
2. **Check logs** while testing
3. **Share the log output** if you need help debugging

The improved logging will show exactly what's happening inside the Edge Function.


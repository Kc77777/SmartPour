# ⚠️ IMPORTANT: Redeploy Edge Function

## The Issue

You're still seeing the error because **the Edge Function hasn't been redeployed yet** with the latest fixes.

## Quick Fix - Deploy Now

Run this command in your terminal:

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

**Wait for**: `Function deployed successfully!`

## After Redeploying

1. **Restart your dev server** (if running):
   ```bash
   # Stop it (Ctrl+C) and restart
   npm run dev
   ```

2. **Test the email function**:
   - Create a transaction
   - Click "Email Receipt"
   - You should now see a **clear error message** instead of "non-2xx status code"

## What You Should See After Redeploy

### If RESEND_API_KEY is NOT set:
**Error message**: "Email service not configured. Please set RESEND_API_KEY in Supabase Edge Function secrets."

**Solution**: Add `RESEND_API_KEY` to Supabase secrets (see EMAIL_SERVICE_SETUP.md)

### If RESEND_API_KEY IS set:
**Success**: "Receipt sent successfully!" ✅

**Or if domain issue**:
**Error message**: "Failed to send email" with details about domain verification

## Check Browser Console

After redeploying, open browser console (F12) and look for:
- `Error structure:` - Shows detailed error info
- `Full error object:` - Complete error details
- `Error details:` - Status code and message

## Still Not Working?

1. **Verify deployment**:
   ```bash
   supabase functions list --project-ref zwqulvkakserzqmzlnjp
   ```
   Should show `send-receipt-email`

2. **Check Supabase Dashboard logs**:
   - Go to https://supabase.com/dashboard
   - Select your project
   - Edge Functions → Logs
   - Select `send-receipt-email`
   - Look for recent errors

3. **Check browser console** for detailed error messages

## Most Common Issue After Redeploy

**"Email service not configured"** → Set `RESEND_API_KEY` in Supabase secrets

The improved error handling will now show you the **actual error** instead of just "non-2xx status code".

**TL;DR**: Run the deploy command above, then test again! 🚀


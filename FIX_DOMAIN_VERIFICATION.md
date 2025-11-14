# Fix Domain Verification Error

## Error: Domain Not Verified

You're seeing this error:
```
The smartpour.com domain is not verified. Please, add and verify your domain on https://resend.com/domains
```

This means:
- ✅ RESEND_API_KEY is set correctly
- ✅ Edge Function is working
- ❌ The FROM email domain (`smartpour.com`) is not verified in Resend

## Quick Fix: Use Test Domain (For Testing)

I've updated the Edge Function to use Resend's test domain by default (`onboarding@resend.dev`), which works immediately without verification.

### Step 1: Redeploy the Edge Function

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

This will use `onboarding@resend.dev` as the FROM email, which works immediately.

### Step 2: Test Email

After redeploying:
1. Create a transaction in your app
2. Click "Email Receipt"
3. Check your email - it should work now! ✅

**Note**: Emails from `onboarding@resend.dev` may go to spam. For production, verify your own domain (see below).

## Production: Verify Your Domain

If you want to use your own domain (like `receipts@smartpour.com`):

### Step 1: Verify Domain in Resend

1. Go to https://resend.com/domains
2. Click **Add Domain**
3. Enter your domain: `smartpour.com` (or your domain)
4. Add the DNS records shown:
   - SPF record
   - DKIM records (2-3 records)
   - DMARC record (optional but recommended)
5. Wait for verification (usually 5-10 minutes)

### Step 2: Set FROM Email in Supabase

After your domain is verified:

1. Go to Supabase Dashboard → Settings → Edge Functions → Secrets
2. Add new secret:
   - Name: `RESEND_FROM_EMAIL`
   - Value: `SmartPour <receipts@smartpour.com>` (use your verified domain)
3. The Edge Function will automatically use this instead of the test domain

### Step 3: Redeploy (Optional)

The Edge Function will pick up the new secret automatically, but you can redeploy if needed:

```bash
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

## Benefits of Verifying Your Domain

- ✅ Better deliverability (less likely to go to spam)
- ✅ Professional appearance
- ✅ Higher email limits
- ✅ Better sender reputation
- ✅ Custom domain in email address

## Current Status

**After redeploying with the fix:**
- Emails will send from `onboarding@resend.dev` (works immediately)
- Check spam folder if email doesn't arrive
- For production, verify your domain and set `RESEND_FROM_EMAIL` secret

## Testing vs Production

- **Testing**: Use `onboarding@resend.dev` (no verification needed) ✅
- **Production**: Verify your domain and set `RESEND_FROM_EMAIL` secret ✅

The Edge Function is now configured to work with both!


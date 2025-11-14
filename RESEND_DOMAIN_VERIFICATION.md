# Resend Domain Verification Guide

## Problem: Can Only Send to Your Own Email

Resend's test domain (`onboarding@resend.dev`) can **only send emails to the account owner's email address** (kcaavas@gmail.com). To send emails to other recipients, you need to **verify a domain**.

## Solution: Verify Your Domain in Resend

### Option 1: Verify Your Own Domain (Recommended for Production)

If you own a domain (e.g., `smartpour.com`), you can verify it:

#### Step 1: Go to Resend Domain Settings

1. Go to https://resend.com/domains
2. Click **Add Domain**
3. Enter your domain (e.g., `smartpour.com`)
4. Click **Add**

#### Step 2: Add DNS Records

Resend will show you DNS records to add. Add them to your domain's DNS settings:

**Example DNS records:**
- **Type**: `TXT`
- **Name**: `@` (or your subdomain)
- **Value**: `resend-verification=abc123...` (Resend provides this)

**Note**: DNS propagation can take up to 48 hours, but usually happens within minutes.

#### Step 3: Verify Domain

1. Go back to https://resend.com/domains
2. Wait for the domain status to show **Verified** (green checkmark)
3. Once verified, you can use any email address from that domain (e.g., `receipts@smartpour.com`)

#### Step 4: Update Supabase Secret

1. Go to Supabase Dashboard → **Settings** → **Edge Functions** → **Secrets**
2. Add or update the secret:
   - **Name**: `RESEND_FROM_EMAIL`
   - **Value**: `SmartPour <receipts@smartpour.com>` (use your verified domain)
3. Click **Save**

#### Step 5: Redeploy Edge Function

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

### Option 2: Use Test Mode (Quick Fix for Development)

For development/testing, you can **only send to your own email** (kcaavas@gmail.com):

1. When testing, use your own email address: `kcaavas@gmail.com`
2. The email will work immediately without domain verification
3. For production, verify a domain (Option 1)

### Option 3: Use a Free Subdomain Service

If you don't own a domain, you can:

1. Get a free subdomain from services like:
   - **Freenom** (free domains like `.tk`, `.ml`)
   - **No-IP** (free dynamic DNS)
   - **Cloudflare** (free domain verification)

2. Verify that subdomain in Resend (follow Option 1 steps)

## Quick Test

After verifying a domain and updating the secret:

1. Create a transaction
2. Click "Email Receipt"
3. Enter **any email address** (not just your own)
4. The email should be sent successfully! ✅

## Troubleshooting

### Domain Not Verifying

- **Check DNS records**: Make sure you added the correct TXT records
- **Wait for propagation**: DNS changes can take up to 48 hours
- **Check DNS settings**: Use tools like `dig` or online DNS checkers to verify

### Still Getting 403 Error

- **Check secret**: Make sure `RESEND_FROM_EMAIL` is set in Supabase secrets
- **Verify domain**: Go to https://resend.com/domains and check status is "Verified"
- **Redeploy function**: Redeploy the Edge Function after adding the secret

### Email Not Arriving

- **Check spam folder**: Emails might be marked as spam initially
- **Check Resend logs**: Go to https://resend.com/logs to see delivery status
- **Verify sender**: Make sure the `from` address uses your verified domain

## Summary

**For Production:**
1. ✅ Verify a domain at https://resend.com/domains
2. ✅ Set `RESEND_FROM_EMAIL` secret in Supabase (e.g., `SmartPour <receipts@yourdomain.com>`)
3. ✅ Redeploy Edge Function
4. ✅ Can now send to any email address!

**For Development/Testing:**
- Use your own email address (kcaavas@gmail.com) - works immediately
- Or verify a domain for full functionality


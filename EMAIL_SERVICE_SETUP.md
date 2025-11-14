# Email Service Setup - Quick Guide

## Problem: Email Says Sent But Not Received

If the Edge Function is deployed and shows success, but you're not receiving emails, it means **RESEND_API_KEY is not configured**.

## Solution: Set Up Resend Email Service

### Step 1: Create Resend Account (Free)

1. Go to https://resend.com
2. Click **Sign Up** (free tier: 3,000 emails/month)
3. Verify your email

### Step 2: Get API Key

1. Go to https://resend.com/api-keys
2. Click **Create API Key**
3. Name it: `SmartPour Production`
4. Copy the API key (starts with `re_...`)
5. **Important**: Save it now - you can't see it again!

### Step 3: Add to Supabase Edge Function Secrets

1. Go to your Supabase Dashboard
2. Click on your project
3. Go to **Settings** → **Edge Functions** → **Secrets**
4. Click **Add new secret**
5. **Name**: `RESEND_API_KEY`
6. **Value**: Paste your Resend API key (starts with `re_...`)
7. Click **Save**

### Step 4: Redeploy Edge Function (Optional)

The Edge Function will automatically pick up the new secret, but you can redeploy if needed:

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

### Step 5: Test Email Sending

1. Create a transaction in your app
2. Click "Email Receipt"
3. Check your email (including spam folder)
4. Check Resend Dashboard → Logs to see delivery status

## Troubleshooting

### Still Not Receiving Emails?

1. **Check Resend Dashboard**:
   - Go to https://resend.com/emails
   - Look for your email in the logs
   - Check status: "Delivered", "Bounced", "Blocked", etc.

2. **Check Spam Folder**:
   - Emails from unverified domains go to spam
   - Verify your domain in Resend for better deliverability

3. **Check Edge Function Logs**:
   ```bash
   supabase functions logs send-receipt-email --project-ref zwqulvkakserzqmzlnjp
   ```
   Or in Supabase Dashboard → Edge Functions → Logs

4. **Verify API Key**:
   - Make sure `RESEND_API_KEY` is set in Supabase secrets
   - Check for typos or extra spaces

5. **Rate Limits**:
   - Free tier: 3,000 emails/month
   - Check your usage in Resend Dashboard

### Common Error Messages

| Error | Meaning | Solution |
|-------|---------|----------|
| "Email service not configured" | RESEND_API_KEY missing | Add it to Supabase secrets |
| "Failed to send email" | API key invalid or expired | Create new API key in Resend |
| "Domain not verified" | Using unverified domain | Use `onboarding@resend.dev` for testing, or verify domain |
| "Rate limit exceeded" | Too many requests | Check Resend dashboard for limits |

## Using Test Email (Quick Setup)

For testing, you can use Resend's test domain:

1. In Supabase Edge Function secrets, set:
   - `RESEND_FROM_EMAIL`: `SmartPour <onboarding@resend.dev>`
2. This works immediately without domain verification
3. For production, verify your own domain

## Production Setup (Recommended)

### Verify Your Domain in Resend

1. In Resend Dashboard → Domains → Add Domain
2. Add your domain: `smartpour.com` (or your domain)
3. Add DNS records to your domain:
   - SPF record
   - DKIM records
   - DMARC record (optional)
4. Wait for verification (usually 5-10 minutes)
5. Update `RESEND_FROM_EMAIL` secret in Supabase:
   - `SmartPour <receipts@yourdomain.com>`

### Benefits of Domain Verification

- ✅ Better deliverability (not in spam)
- ✅ Professional appearance
- ✅ Higher email limits
- ✅ Better sender reputation

## Email Delivery Checklist

- [ ] Resend account created
- [ ] API key generated
- [ ] `RESEND_API_KEY` added to Supabase secrets
- [ ] Test email sent successfully
- [ ] Email received (check spam if needed)
- [ ] Domain verified (for production)
- [ ] Monitoring email delivery in Resend dashboard

## Next Steps

After emails are working:

1. **Monitor Delivery**: Check Resend dashboard regularly
2. **Set Up Webhooks**: For delivery status updates
3. **Configure Alerts**: For failed deliveries
4. **Optimize Templates**: Improve email design
5. **Track Opens**: Use Resend analytics

## Support

- Resend Docs: https://resend.com/docs
- Resend Support: support@resend.com
- Supabase Edge Functions: https://supabase.com/docs/guides/functions


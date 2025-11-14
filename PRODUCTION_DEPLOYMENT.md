# Production Deployment Guide

## ✅ Pre-Deployment Checklist

- [ ] Supabase database migrations run
- [ ] Edge Function deployed
- [ ] Email service configured (Resend/SendGrid)
- [ ] Environment variables set
- [ ] Security policies reviewed
- [ ] RLS policies tested
- [ ] Error handling verified

## 🚀 Deployment Steps

### 1. Build for Production

```bash
npm run build
```

This creates an optimized production build in the `dist/` folder.

### 2. Deploy Frontend

#### Option A: Vercel (Recommended)

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

3. Set environment variables in Vercel Dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

#### Option B: Netlify

1. Install Netlify CLI:
   ```bash
   npm install -g netlify-cli
   ```

2. Deploy:
   ```bash
   netlify deploy --prod
   ```

3. Set environment variables in Netlify Dashboard

#### Option C: Static Hosting (GitHub Pages, etc.)

Upload the `dist/` folder to your static host.

### 3. Configure Supabase Edge Function

#### Deploy Edge Function

```bash
cd /Users/aavaskc/smartpour
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

#### Set Edge Function Secrets

In Supabase Dashboard → Settings → Edge Functions → Secrets:

1. **RESEND_API_KEY**: Your Resend API key
   - Get from: https://resend.com/api-keys
   - Free tier: 3,000 emails/month

2. **RESEND_FROM_EMAIL** (Optional): 
   - Format: `SmartPour <receipts@yourdomain.com>`
   - Must use verified domain in Resend

3. **SUPABASE_URL**: Automatically set
4. **SUPABASE_ANON_KEY**: Automatically set

### 4. Verify Email Service Setup

#### Resend Setup (Recommended)

1. Sign up at https://resend.com
2. Verify your domain (or use `onboarding@resend.dev` for testing)
3. Get API key from dashboard
4. Add to Supabase Edge Function secrets

#### Test Email Sending

1. Create a transaction in the app
2. Click "Email Receipt"
3. Check Resend dashboard → Logs for delivery status
4. Check recipient email (including spam folder)

### 5. Security Configuration

#### Supabase Security

1. **Row-Level Security (RLS)**: Already enabled ✅
2. **API Keys**: Use anon key (already configured)
3. **CORS**: Configure in Supabase Dashboard if needed

#### Edge Function Security

✅ Rate limiting: 10 emails/hour per IP  
✅ Authentication: Requires Supabase auth headers  
✅ Input validation: Email format and required fields  
✅ Error handling: Detailed error messages

#### Additional Security (Optional)

1. **Enable Supabase Auth**: For production multi-user support
2. **Add Domain Restrictions**: In Supabase Dashboard
3. **Set up Monitoring**: Use Supabase Logs
4. **Enable Webhook Verification**: For critical operations

### 6. Environment Variables

#### Frontend (.env.production)

```env
VITE_SUPABASE_URL=https://zwqulvkakserzqmzlnjp.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

#### Edge Function (Supabase Secrets)

Set in Supabase Dashboard → Settings → Edge Functions → Secrets:
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` (optional)

### 7. Monitoring & Debugging

#### Check Edge Function Logs

```bash
supabase functions logs send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

Or in Supabase Dashboard → Edge Functions → Logs

#### Check Email Delivery

- Resend Dashboard → Logs: https://resend.com/emails
- Check delivery status, opens, clicks
- Verify email isn't in spam

#### Common Issues

| Issue | Solution |
|-------|----------|
| Emails not sending | Check RESEND_API_KEY in secrets |
| Rate limit errors | Check Resend plan limits |
| Emails in spam | Verify domain in Resend, use SPF/DKIM |
| Edge Function errors | Check logs in Supabase Dashboard |

## 🔒 Production Security Checklist

- [x] RLS policies enabled on all tables
- [x] Edge Function rate limiting enabled
- [x] Input validation on all forms
- [x] Environment variables not exposed
- [x] CORS properly configured
- [ ] Domain verification (for email)
- [ ] SSL/HTTPS enabled
- [ ] Error messages don't expose sensitive data
- [ ] API keys secured (never in client code)

## 📊 Post-Deployment Verification

1. **Database**: Transactions saving correctly
2. **Dashboard**: Data loading and displaying
3. **Email**: Receipts being sent successfully
4. **Real-time**: Dashboard updates in real-time
5. **Errors**: Proper error handling displayed

## 🛠️ Maintenance

### Regular Tasks

1. **Monitor Edge Function logs** for errors
2. **Check email delivery rates** in Resend
3. **Review database growth** in Supabase
4. **Update dependencies** regularly:
   ```bash
   npm audit fix
   ```

### Backup

- Supabase automatically backs up database
- Manual backup: Export from Supabase Dashboard
- Code: Use Git for version control

## 📝 Production URLs

Update these after deployment:

- Frontend: `https://your-app.vercel.app`
- Supabase Dashboard: `https://supabase.com/dashboard/project/zwqulvkakserzqmzlnjp`
- Edge Function: `https://zwqulvkakserzqmzlnjp.supabase.co/functions/v1/send-receipt-email`

## 🆘 Troubleshooting

### Emails not sending

1. Check Supabase Edge Function logs
2. Verify RESEND_API_KEY is set correctly
3. Check Resend dashboard for errors
4. Verify domain is verified in Resend
5. Check rate limits

### Database errors

1. Verify RLS policies are correct
2. Check Supabase logs
3. Verify vendor ID is correct
4. Check database connection

### Build errors

1. Check Node.js version: `node --version` (should be 18+)
2. Clear cache: `rm -rf node_modules package-lock.json && npm install`
3. Check TypeScript errors: `npm run build`


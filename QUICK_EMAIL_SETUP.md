# Quick Email Setup Guide

## The Problem
You're seeing: "✗ Failed to send a request to the Edge Function"

This means the Edge Function hasn't been deployed yet. Let's fix it!

## Quick Fix (5 minutes)

### 1. Install Supabase CLI

**On macOS (using Homebrew):**
```bash
brew install supabase/tap/supabase
```

**On Linux (using npm/npx):**
```bash
npx supabase --help  # Will auto-install on first use
```

**Alternative - Direct Download:**
Visit: https://github.com/supabase/cli#install-the-cli

### 2. Login

```bash
supabase login
```

This opens your browser. Click "Authorize" to login.

### 3. Link Your Project

```bash
cd /Users/aavaskc/smartpour
supabase link --project-ref zwqulvkakserzqmzlnjp
```

When asked for database password:
- Go to Supabase Dashboard → Settings → Database
- Copy the database password
- Paste it when prompted

### 4. Deploy the Function

```bash
supabase functions deploy send-receipt-email
```

You should see:
```
Deploying send-receipt-email...
Function deployed successfully!
```

### 5. Test It!

1. Run `npm run dev`
2. Create a transaction (pour and stop)
3. Click "Email Receipt"
4. You should see: "✓ Receipt sent successfully!" (or a helpful error message)

## What About Actually Sending Emails?

Right now, the function is deployed but emails won't actually be sent until you set up an email service. The function will work but log emails instead of sending them.

### To Enable Real Email Sending:

1. Sign up at https://resend.com (free tier available)
2. Get your API key
3. In Supabase Dashboard:
   - Go to **Settings** → **Edge Functions** → **Secrets**
   - Add secret: `RESEND_API_KEY` = `your-api-key`
4. Redeploy (or it will pick up the secret automatically)

## Troubleshooting

### "Command not found: supabase"
→ On macOS: Install using `brew install supabase/tap/supabase`
→ On Linux: Use `npx supabase` or follow: https://github.com/supabase/cli#install-the-cli

### "Authentication failed"
→ Run `supabase login` again
→ Make sure you're logged in to the correct account

### "Project not found"
→ Check your project ref: `zwqulvkakserzqmzlnjp`
→ Make sure you're in the correct directory

### Function deployed but still getting errors
→ Check Supabase Dashboard → Edge Functions → Logs
→ Look for error messages there

### Want to test without email service?
The function will work without Resend! It will just log the email instead of sending it. You'll see "Email service not configured" but the function will succeed.


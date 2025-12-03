# Setup Guide: New Features (Manufacturer, Stripe, SMS)

This guide walks you through setting up the new features in Supabase.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Open the file: `supabase/migrations/003_add_manufacturer_to_products.sql`
4. Copy the entire SQL content and paste it into the SQL Editor
5. Click **Run** to execute the migration
6. Verify: Go to **Table Editor** → `products` table → You should see `manufacturer_name` and `manufacturer_location` columns

## Step 2: Deploy Edge Functions

Deploy the three new Edge Functions to Supabase:

```bash
cd /Users/aavaskc/smartpour

# Deploy Stripe payment functions
supabase functions deploy create-payment-intent --project-ref zwqulvkakserzqmzlnjp

supabase functions deploy capture-payment --project-ref zwqulvkakserzqmzlnjp

# Deploy SMS function
supabase functions deploy send-sms-receipt --project-ref zwqulvkakserzqmzlnjp

# Redeploy email function (to include manufacturer in template)
supabase functions deploy send-receipt-email --project-ref zwqulvkakserzqmzlnjp
```

**Or deploy all at once:**
```bash
supabase functions deploy --project-ref zwqulvkakserzqmzlnjp
```

## Step 3: Configure Stripe (Optional - Works in Demo Mode Without This)

If you want to use real Stripe payments:

1. **Get Stripe API Keys:**
   - Go to https://stripe.com and sign up/login
   - Go to **Developers** → **API Keys**
   - Copy your **Secret key** (starts with `sk_test_` for test mode or `sk_live_` for production)

2. **Add Stripe Secret to Supabase:**
   - Go to Supabase Dashboard → **Settings** → **Edge Functions** → **Secrets**
   - Click **Add new secret**
   - **Name**: `STRIPE_SECRET_KEY`
   - **Value**: Paste your Stripe secret key (e.g., `sk_test_...`)
   - Click **Save**

3. **Note:** The app works in **demo mode** without Stripe keys - payments will be simulated.

## Step 4: Configure SMS Service (Optional - Works in Demo Mode Without This)

Choose one: **Twilio** OR **MessageBird**

### Option A: Twilio

1. **Get Twilio Credentials:**
   - Go to https://www.twilio.com and sign up/login
   - Go to **Console** → **Account Info**
   - Copy:
     - **Account SID** (starts with `AC...`)
     - **Auth Token** (click to reveal)
   - Get a **Phone Number**:
     - Go to **Phone Numbers** → **Manage** → **Buy a number**
     - Choose a number (free trial numbers available)

2. **Add Twilio Secrets to Supabase:**
   - Go to Supabase Dashboard → **Settings** → **Edge Functions** → **Secrets**
   - Add these three secrets:
     - **Name**: `TWILIO_ACCOUNT_SID` → **Value**: Your Account SID
     - **Name**: `TWILIO_AUTH_TOKEN` → **Value**: Your Auth Token
     - **Name**: `TWILIO_FROM_NUMBER` → **Value**: Your Twilio phone number (e.g., `+1234567890`)

### Option B: MessageBird

1. **Get MessageBird Credentials:**
   - Go to https://www.messagebird.com and sign up/login
   - Go to **API** → **API Access**
   - Copy your **API Key** (starts with `...`)
   - Set an **Originator** (sender name/number) in your account

2. **Add MessageBird Secrets to Supabase:**
   - Go to Supabase Dashboard → **Settings** → **Edge Functions** → **Secrets**
   - Add these two secrets:
     - **Name**: `MESSAGEBIRD_API_KEY` → **Value**: Your API key
     - **Name**: `MESSAGEBIRD_ORIGINATOR` → **Value**: Your originator (e.g., `SmartPour` or `+1234567890`)

**Note:** The app works in **demo mode** without SMS service keys - SMS sending will be simulated.

## Step 5: Verify Setup

### Test Manufacturer Feature:
1. Start the app: `npm run dev`
2. Go to Simulator
3. Create a transaction
4. Check receipt modal - should show manufacturer name
5. Send email receipt - should include manufacturer in email

### Test Stripe (Demo Mode):
1. Start a pour - should show "Payment hold created (demo mode)"
2. Stop the pour - should show "Payment captured (demo mode)"
3. **With Stripe configured:** Should show actual payment status

### Test SMS (Demo Mode):
1. Create a transaction
2. In receipt modal, enter phone number (e.g., `+61412345678`)
3. Click "Send SMS Receipt"
4. Should show "SMS sent (demo mode)"
5. **With SMS service configured:** Should actually send SMS

## Summary of Secrets to Add

**Required:** None (everything works in demo mode)

**Optional for Real Stripe:**
- `STRIPE_SECRET_KEY`

**Optional for Real SMS (choose one set):**
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_FROM_NUMBER`

**OR:**
- `MESSAGEBIRD_API_KEY`
- `MESSAGEBIRD_ORIGINATOR`

## Quick Setup Checklist

- [ ] Run migration `003_add_manufacturer_to_products.sql` in Supabase SQL Editor
- [ ] Deploy Edge Functions (4 functions: create-payment-intent, capture-payment, send-sms-receipt, send-receipt-email)
- [ ] (Optional) Add `STRIPE_SECRET_KEY` secret if you want real Stripe payments
- [ ] (Optional) Add Twilio OR MessageBird secrets if you want real SMS
- [ ] Test features in the app

## Troubleshooting

### Edge Functions not deploying?
- Make sure you're logged in: `supabase login`
- Check your project ref is correct: `zwqulvkakserzqmzlnjp`
- Verify Supabase CLI is installed: `supabase --version`

### Stripe/SMS not working?
- Check secrets are set correctly in Supabase Dashboard
- Check Edge Function logs: Supabase Dashboard → **Edge Functions** → **Logs**
- Verify secret names match exactly (case-sensitive)

### Database migration failing?
- Make sure you have permission to alter tables
- Check if columns already exist (migration uses `add column if not exists`)


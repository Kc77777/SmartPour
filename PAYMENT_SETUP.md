# Payment System Setup Guide

This guide explains how to complete the Stripe payment integration for the SmartPour system.

## Current Implementation

The payment system uses Stripe's **pre-authorization and capture** flow:

1. **Create Payment Intent** - Holds an estimated amount when session starts
2. **Capture Payment** - Captures the actual amount when session completes

## ⚠️ Important: Payment Method Collection

Currently, the system creates PaymentIntents but **does not collect payment method details**. For a complete payment flow, you need to:

### Option 1: Stripe Elements Integration (Recommended for new payments)

Add Stripe Elements to collect card details before creating the PaymentIntent. This requires:

1. **Install Stripe.js in frontend:**
   ```bash
   npm install @stripe/stripe-js @stripe/react-stripe-js
   ```

2. **Add Stripe Elements component** before payment intent creation

3. **Confirm PaymentIntent with payment method** after collection

### Option 2: Saved Payment Methods (Recommended for repeat customers)

Use Stripe Customer API to save payment methods and reuse them.

### Option 3: Stripe Terminal (For in-person payments)

If using Stripe Terminal devices, payment methods are collected on the device.

## Setup Steps

### 1. Get Stripe API Keys

1. Sign up at [https://stripe.com](https://stripe.com)
2. Go to **Developers → API keys**
3. Copy your **Secret key** (starts with `sk_test_` for test mode or `sk_live_` for live)
4. Copy your **Publishable key** (starts with `pk_test_` or `pk_live_`)

### 2. Configure Supabase Edge Functions

Set the Stripe secret key as a Supabase secret:

```bash
# Using Supabase CLI
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_secret_key_here --project-ref YOUR_PROJECT_REF

# Or via Supabase Dashboard:
# 1. Go to Project Settings → Edge Functions → Secrets
# 2. Add secret: STRIPE_SECRET_KEY
# 3. Value: Your Stripe secret key
```

### 3. Test the Integration

The system works in **demo mode** when Stripe keys are not configured. To test with real Stripe:

1. Set `STRIPE_SECRET_KEY` in Supabase
2. Use Stripe test card: `4242 4242 4242 4242`
3. Any future expiry date and CVC

### 4. Deploy Edge Functions

Make sure both payment functions are deployed:

```bash
supabase functions deploy create-payment-intent --project-ref YOUR_PROJECT_REF
supabase functions deploy capture-payment --project-ref YOUR_PROJECT_REF
```

## Current Flow (Without Payment Method Collection)

```
User starts session
  ↓
Create PaymentIntent (amount held, but not confirmed)
  ↓
User pours items
  ↓
Complete session
  ↓
Capture PaymentIntent (fails if not confirmed with payment method)
```

## Recommended Complete Flow

```
User starts session
  ↓
Collect payment method (Stripe Elements or saved method)
  ↓
Create PaymentIntent with payment method → Confirm
  ↓
Payment authorized (amount held)
  ↓
User pours items
  ↓
Complete session
  ↓
Capture PaymentIntent with final amount
  ↓
Payment completed
```

## Edge Functions

### `create-payment-intent`
- Creates a Stripe PaymentIntent with `capture_method: 'manual'`
- Amount is estimated (2.5x buffer for multiple items)
- Returns `paymentIntentId` and `clientSecret`

### `capture-payment`
- Updates PaymentIntent amount if different from estimate
- Captures the payment
- Returns success/failure status

## Environment Variables

Required in Supabase Edge Functions:
- `STRIPE_SECRET_KEY` - Your Stripe secret key (required for real payments)

Optional (for demo mode):
- If not set, functions simulate success for testing

## Error Handling

The system gracefully handles:
- Missing Stripe keys (demo mode)
- PaymentIntent creation failures (continues in demo)
- Capture failures (shows error, keeps transaction)

## Next Steps to Complete Integration

1. **Add Payment Method Collection:**
   - Install Stripe.js: `npm install @stripe/stripe-js @stripe/react-stripe-js`
   - Create payment method collection component
   - Update `handleStart` to confirm PaymentIntent with payment method

2. **Add Payment Status Tracking:**
   - Store payment status in transactions table
   - Add payment retry logic
   - Add payment cancellation flow

3. **Add Webhook Handler:**
   - Create `stripe-webhook` Edge Function
   - Handle payment_intent.succeeded, payment_intent.payment_failed
   - Update transaction status in database

4. **Test End-to-End:**
   - Test with Stripe test cards
   - Test error scenarios
   - Test multi-item sessions

## Demo Mode

When `STRIPE_SECRET_KEY` is not configured:
- ✅ PaymentIntent creation simulates success
- ✅ Payment capture simulates success
- ⚠️ No actual payment is processed
- ⚠️ Use for development/testing only

## Security Notes

- ✅ Stripe secret keys are stored as Supabase secrets (secure)
- ✅ PaymentIntents use manual capture (allows amount adjustment)
- ⚠️ Never expose secret keys in client code
- ⚠️ Always use HTTPS in production
- ⚠️ Validate amounts server-side

## Support

For Stripe documentation:
- [Payment Intents API](https://stripe.com/docs/payments/payment-intents)
- [Manual Capture](https://stripe.com/docs/payments/capture-later)
- [Stripe Elements](https://stripe.com/docs/stripe-js)


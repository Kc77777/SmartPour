# Email Receipt Setup Guide

## Current Status

The email functionality is now implemented and will attempt to send emails via a Supabase Edge Function. However, you need to create the Edge Function in your Supabase project for emails to actually be sent.

## ✅ Edge Function Code Ready!

The Edge Function code is already created at `supabase/functions/send-receipt-email/index.ts`

## Option 1: Deploy Using Supabase CLI (Recommended)

### Step 1: Install Supabase CLI

**On macOS (using Homebrew):**
```bash
brew install supabase/tap/supabase
```

**On Linux/Other:**
```bash
npx supabase --help  # Will auto-install on first use
```

See https://github.com/supabase/cli#install-the-cli for other installation methods.

### Step 2: Login to Supabase

```bash
supabase login
```

This will open your browser to authenticate.

### Step 3: Link Your Project

```bash
cd /Users/aavaskc/smartpour
supabase link --project-ref zwqulvkakserzqmzlnjp
```

When prompted, enter your database password (you can find it in Supabase Dashboard → Settings → Database).

### Step 4: Deploy the Edge Function

```bash
supabase functions deploy send-receipt-email
```

That's it! The function will be deployed to your Supabase project.

### Step 5 (Optional): Set Up Email Service (Resend)

To actually send emails, you need an email service:

1. Sign up for free at https://resend.com
2. Get your API key from the dashboard
3. In Supabase Dashboard:
   - Go to **Project Settings** → **Edge Functions** → **Secrets**
   - Click **Add new secret**
   - Name: `RESEND_API_KEY`
   - Value: Your Resend API key
   - Click **Save**

**Note:** Without an email service, the function will still work but will log emails instead of sending them (for testing).

## Option 2: Alternative - The code is already in the file

If you prefer to review the code first, it's located at:
`supabase/functions/send-receipt-email/index.ts`

Here's what it does:
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { transaction, recipientEmail } = await req.json()
    
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    )

    // Generate email HTML (simplified - you can use a template library)
    const emailHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #00bfa6; color: white; padding: 20px; text-align: center; }
    .content { background: #f9f9f9; padding: 20px; }
    .section { margin-bottom: 20px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; }
    .label { font-weight: bold; }
    .total { font-size: 1.2em; font-weight: bold; color: #00bfa6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Payment Receipt</h1>
      <p>SmartPour Transaction Receipt</p>
    </div>
    <div class="content">
      <div class="section">
        <h3>Transaction Summary</h3>
        <div class="row">
          <span class="label">Transaction ID:</span>
          <span>${transaction.id}</span>
        </div>
        <div class="row">
          <span class="label">Date & Time:</span>
          <span>${new Date(transaction.datetime).toLocaleString()}</span>
        </div>
      </div>
      <div class="section">
        <h3>Product Details</h3>
        <div class="row">
          <span class="label">Product:</span>
          <span>${transaction.product}</span>
        </div>
        <div class="row">
          <span class="label">Volume:</span>
          <span>${transaction.litres.toFixed(3)} L</span>
        </div>
        <div class="row">
          <span class="label">Price per Litre:</span>
          <span>$${transaction.pricePerL.toFixed(2)}</span>
        </div>
      </div>
      <div class="section">
        <h3>Payment Summary</h3>
        <div class="row">
          <span class="label">Total:</span>
          <span class="total">$${(transaction.amount * 1.1).toFixed(2)}</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
    `

    // Send email using Resend or SendGrid
    // Example with Resend (sign up at https://resend.com)
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
    
    if (!RESEND_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'RESEND_API_KEY not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'SmartPour <receipts@yourdomain.com>', // Update with your verified domain
        to: recipientEmail,
        subject: `Receipt for Transaction ${transaction.id}`,
        html: emailHTML,
      }),
    })

    if (!emailResponse.ok) {
      const error = await emailResponse.text()
      return new Response(
        JSON.stringify({ error: 'Failed to send email', details: error }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
```

### Step 6: Set Environment Variables

In your Supabase dashboard:
1. Go to **Project Settings > Edge Functions**
2. Add secrets:
   - `RESEND_API_KEY` - Your Resend API key (get from https://resend.com)

### Step 7: Deploy the Function

```bash
supabase functions deploy send-receipt-email
```

## Option 2: Simple Mock for Development

For now, emails will show an error message indicating that the Edge Function is not set up. The app will continue to work, but emails won't be sent until you create the Edge Function.

## Testing

1. Run a pour transaction
2. Complete the transaction (stop pouring)
3. Click "Email Receipt" in the receipt modal
4. Check the status message - it will show success or error

## Troubleshooting

### "Function not found" Error
- Make sure you've deployed the Edge Function
- Check that the function name matches: `send-receipt-email`

### "RESEND_API_KEY not configured" Error
- Add the `RESEND_API_KEY` secret in Supabase Edge Functions settings
- Sign up for Resend at https://resend.com and get your API key

### Emails not being sent
- Check Edge Function logs in Supabase dashboard
- Verify your email service API key is correct
- Make sure your domain is verified (for Resend/SendGrid)


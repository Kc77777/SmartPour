import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RequestBody {
  amountEstimate: number;
  currency?: string;
  email?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body: RequestBody = await req.json()
    const { amountEstimate, currency = 'usd', email } = body

    if (!amountEstimate || amountEstimate <= 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid amount estimate' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')

    // If Stripe not configured, simulate success for demo mode
    if (!STRIPE_SECRET_KEY) {
      console.warn('⚠️ STRIPE_SECRET_KEY not set - simulating payment intent creation')
      return new Response(
        JSON.stringify({
          success: true,
          clientSecret: 'demo_client_secret_' + Date.now(),
          paymentIntentId: 'demo_pi_' + Date.now(),
          demo: true,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create PaymentIntent with manual capture
    const amountInCents = Math.round(amountEstimate * 100) // Convert to cents

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        amount: amountInCents.toString(),
        currency: currency.toLowerCase(),
        capture_method: 'manual',
        ...(email && { receipt_email: email }),
        metadata: JSON.stringify({
          estimated_amount: amountEstimate.toString(),
          created_at: new Date().toISOString(),
        }),
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Stripe API error:', errorText)
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to create payment intent',
          details: errorText,
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const paymentIntent = await response.json()

    return new Response(
      JSON.stringify({
        success: true,
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    console.error('Error creating payment intent:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error?.message || 'Internal server error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})


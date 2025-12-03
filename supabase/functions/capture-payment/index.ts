import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RequestBody {
  paymentIntentId: string;
  finalAmount: number;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body: RequestBody = await req.json()
    const { paymentIntentId, finalAmount } = body

    if (!paymentIntentId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing paymentIntentId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!finalAmount || finalAmount <= 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid final amount' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')

    // If Stripe not configured, simulate success for demo mode
    if (!STRIPE_SECRET_KEY) {
      console.warn('⚠️ STRIPE_SECRET_KEY not set - simulating payment capture')
      return new Response(
        JSON.stringify({
          success: true,
          paymentIntentId,
          demo: true,
          message: 'Payment captured (demo mode)',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get the PaymentIntent to check current amount
    const getResponse = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
      },
    })

    if (!getResponse.ok) {
      const errorText = await getResponse.text()
      console.error('Stripe API error getting PaymentIntent:', errorText)
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to retrieve payment intent',
          details: errorText,
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const paymentIntent = await getResponse.json()
    const currentAmount = paymentIntent.amount / 100 // Convert from cents

    // Update amount if final amount differs
    if (Math.abs(currentAmount - finalAmount) > 0.01) {
      const finalAmountInCents = Math.round(finalAmount * 100)
      
      const updateResponse = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          amount: finalAmountInCents.toString(),
        }),
      })

      if (!updateResponse.ok) {
        const errorText = await updateResponse.text()
        console.error('Stripe API error updating PaymentIntent:', errorText)
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Failed to update payment intent amount',
            details: errorText,
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Capture the payment
    const captureResponse = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })

    if (!captureResponse.ok) {
      const errorText = await captureResponse.text()
      console.error('Stripe API error capturing payment:', errorText)
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to capture payment',
          details: errorText,
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const capturedIntent = await captureResponse.json()

    return new Response(
      JSON.stringify({
        success: true,
        paymentIntentId: capturedIntent.id,
        amount: capturedIntent.amount / 100,
        status: capturedIntent.status,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    console.error('Error capturing payment:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error?.message || 'Internal server error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})


import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RequestBody {
  txId: string;
  phone: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body: RequestBody = await req.json()
    const { txId, phone } = body

    if (!txId || !phone) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing txId or phone' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate phone format (basic validation)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/
    if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid phone number format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'Supabase not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch transaction from Supabase (with product info if product_id exists)
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .select('*, products(manufacturer_name, manufacturer_location, supplier, supplier_acronym, product_variation, product_type)')
      .eq('id', txId)
      .single()

    if (txError || !transaction) {
      console.error('Error fetching transaction:', txError)
      return new Response(
        JSON.stringify({ success: false, error: 'Transaction not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get manufacturer/supplier info from product if available
    const product = transaction.products as any
    
    // Remove duplicates: if supplier and manufacturer_name are the same, only use one
    let supplierName = null
    if (product?.supplier || product?.manufacturer_name) {
      const hasBoth = !!product?.supplier && !!product?.manufacturer_name
      const areSame = hasBoth && String(product.supplier).toLowerCase() === String(product.manufacturer_name).toLowerCase()
      
      if (areSame || product?.supplier) {
        supplierName = product.supplier || product.manufacturer_name
      } else {
        supplierName = product.manufacturer_name
      }
      
      // Check if supplier/manufacturer is already in product name (avoid duplicates)
      const productNameLower = String(transaction.product_name || '').toLowerCase()
      const supplierNameLower = String(supplierName || '').toLowerCase()
      if (productNameLower.includes(supplierNameLower)) {
        supplierName = null // Don't show if already in product name
      }
    }
    
    const supplierAcronym = product?.supplier_acronym || null
    const productVariation = product?.product_variation || null
    
    // Build SMS message
    const formattedDate = new Date(transaction.created_at).toLocaleDateString()
    let productInfo = transaction.product_name
    if (productVariation) {
      productInfo += ` (${productVariation})`
    }
    const supplierInfo = supplierName 
      ? `\nSupplier: ${supplierName}${supplierAcronym ? ` (${supplierAcronym})` : ''}`
      : ''
    
    const smsMessage = `SmartPour Receipt
Product: ${productInfo}${supplierInfo}
Volume: ${transaction.litres.toFixed(3)} L
Amount: $${transaction.amount.toFixed(2)}
Date: ${formattedDate}
Thank you for choosing SmartPour 🌱`

    // Check for SMS service configuration
    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID')
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN')
    const TWILIO_FROM_NUMBER = Deno.env.get('TWILIO_FROM_NUMBER')
    
    const MESSAGEBIRD_API_KEY = Deno.env.get('MESSAGEBIRD_API_KEY')
    const MESSAGEBIRD_ORIGINATOR = Deno.env.get('MESSAGEBIRD_ORIGINATOR')

    // If no SMS service configured, simulate success for demo mode
    if (!TWILIO_ACCOUNT_SID && !MESSAGEBIRD_API_KEY) {
      console.warn('⚠️ SMS service not configured - simulating SMS send')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'SMS sent (demo mode)',
          demo: true,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let smsResponse: Response | null = null

    // Try Twilio first
    if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM_NUMBER) {
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`
      
      const twilioAuth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`)
      
      smsResponse = await fetch(twilioUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${twilioAuth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: TWILIO_FROM_NUMBER,
          To: phone,
          Body: smsMessage,
        }),
      })

      if (smsResponse.ok) {
        const twilioData = await smsResponse.json()
        return new Response(
          JSON.stringify({
            success: true,
            message: 'SMS sent successfully',
            messageId: twilioData.sid,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Try MessageBird if Twilio failed or not configured
    if (MESSAGEBIRD_API_KEY && MESSAGEBIRD_ORIGINATOR) {
      const messagebirdUrl = 'https://rest.messagebird.com/messages'
      
      smsResponse = await fetch(messagebirdUrl, {
        method: 'POST',
        headers: {
          'Authorization': `AccessKey ${MESSAGEBIRD_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originator: MESSAGEBIRD_ORIGINATOR,
          recipients: [phone],
          body: smsMessage,
        }),
      })

      if (smsResponse.ok) {
        const mbData = await smsResponse.json()
        return new Response(
          JSON.stringify({
            success: true,
            message: 'SMS sent successfully',
            messageId: mbData.id,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // If we get here, SMS sending failed
    const errorText = smsResponse ? await smsResponse.text() : 'No SMS service configured'
    console.error('SMS sending failed:', errorText)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Failed to send SMS',
        details: errorText,
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    console.error('Error sending SMS:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error?.message || 'Internal server error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})


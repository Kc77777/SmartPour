import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Rate limiting: simple in-memory store (use Redis in production)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 10 // max emails per hour per IP
const RATE_LIMIT_WINDOW = 3600000 // 1 hour in milliseconds

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const record = rateLimitStore.get(ip)
  
  if (!record || now > record.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW })
    return true
  }
  
  if (record.count >= RATE_LIMIT) {
    return false
  }
  
  record.count++
  return true
}

function getClientIP(req: Request): string {
  // Get IP from various headers (Cloudflare, etc.)
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  const realIP = req.headers.get('x-real-ip')
  if (realIP) {
    return realIP
  }
  return 'unknown'
}

interface Transaction {
  id: string;
  datetime: string;
  product: string;
  litres: number;
  pricePerL: number;
  amount: number;
  manufacturerName?: string;
  manufacturerLocation?: string;
  supplier?: string;
  supplierAcronym?: string;
  productCategory?: string;
  productType?: string;
  productVariation?: string;
  sku?: string;
  productConcentrate?: boolean;
}

interface RequestBody {
  transaction: Transaction;
  recipientEmail: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Log incoming request for debugging
  console.log('Received request:', {
    method: req.method,
    url: req.url,
    headers: Object.fromEntries(req.headers.entries()),
  })

  try {
    // Security: Rate limiting
    const clientIP = getClientIP(req)
    if (!checkRateLimit(clientIP)) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse request body
    let requestBody: RequestBody
    try {
      const bodyText = await req.text()
      console.log('Request body received:', bodyText)
      requestBody = JSON.parse(bodyText)
      console.log('Parsed request body:', JSON.stringify(requestBody))
    } catch (error: any) {
      console.error('Error parsing request body:', error)
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Invalid JSON in request body',
          details: error?.message || 'Could not parse request body'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { transaction, recipientEmail } = requestBody
    
    // Validate required fields
    if (!transaction || !recipientEmail) {
      return new Response(
        JSON.stringify({ error: 'Missing transaction or recipientEmail' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate transaction has required properties
    if (!transaction.id || !transaction.datetime || !transaction.product || 
        typeof transaction.amount !== 'number' || typeof transaction.litres !== 'number' || 
        typeof transaction.pricePerL !== 'number') {
      return new Response(
        JSON.stringify({ error: 'Invalid transaction data. Missing required fields.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(recipientEmail)) {
      return new Response(
        JSON.stringify({ error: 'Invalid email address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Calculate totals with safe defaults
    const taxRate = 0.1
    const subtotal = Number(transaction.amount) || 0
    const tax = subtotal * taxRate
    const total = subtotal + tax
    
    // Ensure transaction.id is a string for substring
    const transactionId = String(transaction.id || '')
    
    // Ensure safe number conversions for display
    const litres = Number(transaction.litres) || 0
    const pricePerL = Number(transaction.pricePerL) || 0
    
    // Ensure safe date conversion
    let formattedDate = 'Invalid date'
    try {
      formattedDate = new Date(transaction.datetime).toLocaleString()
    } catch (e) {
      console.error('Error formatting date:', e)
      formattedDate = transaction.datetime || new Date().toLocaleString()
    }

    // Safely extract optional fields with defaults
    console.log('Extracting optional fields from transaction:', {
      hasSupplier: !!transaction.supplier,
      hasManufacturerName: !!transaction.manufacturerName,
      hasProductType: !!transaction.productType,
      hasProductVariation: !!transaction.productVariation,
      hasSku: !!transaction.sku,
      hasProductConcentrate: transaction.productConcentrate !== undefined,
    })
    
    const productType = transaction?.productType ? String(transaction.productType) : ''
    const productVariation = transaction?.productVariation ? String(transaction.productVariation) : ''
    
    // Remove duplicates: if supplier and manufacturerName are the same, only use one
    let supplier = ''
    if (transaction?.supplier || transaction?.manufacturerName) {
      const hasBoth = !!transaction.supplier && !!transaction.manufacturerName
      const areSame = hasBoth && String(transaction.supplier).toLowerCase() === String(transaction.manufacturerName).toLowerCase()
      
      if (areSame || transaction?.supplier) {
        supplier = String(transaction.supplier || transaction.manufacturerName || '')
      } else {
        supplier = String(transaction.manufacturerName || '')
      }
      
      // Check if supplier/manufacturer is already in product name (avoid duplicates)
      const productNameLower = String(transaction?.product || '').toLowerCase()
      const supplierNameLower = supplier.toLowerCase()
      if (productNameLower.includes(supplierNameLower)) {
        supplier = '' // Don't show if already in product name
      }
    }
    
    const supplierAcronym = transaction?.supplierAcronym ? String(transaction.supplierAcronym) : ''
    const manufacturerLocation = transaction?.manufacturerLocation ? String(transaction.manufacturerLocation) : ''
    const sku = transaction?.sku ? String(transaction.sku) : ''
    const productConcentrate = transaction?.productConcentrate !== undefined && transaction?.productConcentrate !== null ? Boolean(transaction.productConcentrate) : undefined

    // Build optional sections for HTML
    let typeVariationSection = ''
    if (productType || productVariation) {
      const typeText = productType && productVariation ? productType + ' - ' + productVariation : productType || productVariation
      typeVariationSection = '<div class="row">' +
        '<span class="label">Type & Variation:</span>' +
        '<span class="value">' + typeText + '</span>' +
        '</div>'
    }

    let supplierSection = ''
    if (supplier) {
      const locationHtml = manufacturerLocation ? '<div style="font-size: 11px; color: #666; margin-top: 4px;">' + manufacturerLocation + '</div>' : ''
      const acronymText = supplierAcronym ? ' (' + supplierAcronym + ')' : ''
      supplierSection = '<div class="row" style="background: #f0fdfa; padding: 10px; border-radius: 6px; border: 1px solid #00bfa6; margin: 8px 0;">' +
        '<span class="label" style="font-weight: bold; color: #00bfa6;">Manufacturer / Supplier:</span>' +
        '<span class="value" style="font-weight: 600;">' + supplier + acronymText + '</span>' +
        locationHtml +
        '</div>'
    }

    let skuSection = ''
    if (sku) {
      skuSection = '<div class="row">' +
        '<span class="label">SKU:</span>' +
        '<span class="value">' + sku + '</span>' +
        '</div>'
    }

    let concentrateSection = ''
    if (productConcentrate !== undefined) {
      const concentrateText = productConcentrate ? 'Yes' : 'No'
      concentrateSection = '<div class="row">' +
        '<span class="label">Concentrate:</span>' +
        '<span class="value">' + concentrateText + '</span>' +
        '</div>'
    }

    // Generate email HTML
    console.log('Building HTML sections:', {
      hasTypeVariation: !!(productType || productVariation),
      hasSupplier: !!supplier,
      hasSku: !!sku,
      hasConcentrate: productConcentrate !== undefined,
    })
    
    let emailHTML = ''
    try {
      emailHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; 
      line-height: 1.6; 
      color: #333; 
      margin: 0;
      padding: 0;
      background-color: #f5f5f5;
    }
    .container { 
      max-width: 600px; 
      margin: 20px auto; 
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header { 
      background: linear-gradient(135deg, #00bfa6 0%, #00a693 100%); 
      color: white; 
      padding: 30px 20px; 
      text-align: center; 
    }
    .header h1 { 
      margin: 0; 
      font-size: 28px;
      font-weight: 600;
    }
    .header p { 
      margin: 10px 0 0 0; 
      opacity: 0.9;
      font-size: 14px;
    }
    .content { 
      padding: 30px 20px; 
    }
    .section { 
      margin-bottom: 25px; 
    }
    .section:last-child {
      margin-bottom: 0;
    }
    .section h3 { 
      color: #00bfa6; 
      border-bottom: 2px solid #00bfa6; 
      padding-bottom: 8px; 
      margin-bottom: 15px;
      font-size: 18px;
      font-weight: 600;
    }
    .row { 
      display: flex; 
      justify-content: space-between; 
      padding: 10px 0; 
      border-bottom: 1px solid #eee;
    }
    .row:last-child {
      border-bottom: none;
    }
    .label { 
      font-weight: 600; 
      color: #666;
    }
    .value { 
      color: #333;
    }
    .total { 
      font-size: 20px; 
      font-weight: bold; 
      color: #00bfa6;
      margin-top: 10px;
    }
    .total .label {
      font-size: 20px;
    }
    .total .value {
      font-size: 24px;
    }
    .certification { 
      background: #f0fdfa; 
      border: 1px solid #00bfa6; 
      border-radius: 6px; 
      padding: 15px; 
      margin-top: 25px;
    }
    .certification h3 {
      margin-top: 0;
      font-size: 16px;
    }
    .badges {
      display: flex;
      gap: 10px;
      margin-top: 10px;
    }
    .badge {
      padding: 6px 12px;
      background: rgba(0, 191, 166, 0.1);
      border: 1px solid #00bfa6;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      color: #00bfa6;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .footer { 
      text-align: center; 
      margin-top: 30px; 
      color: #999; 
      font-size: 12px; 
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✓ Payment Receipt</h1>
      <p>SmartPour Transaction Receipt</p>
    </div>
    <div class="content">
      <div class="section">
        <h3>Transaction Summary</h3>
        <div class="row">
          <span class="label">Transaction ID:</span>
          <span class="value">${transactionId}</span>
        </div>
        <div class="row">
          <span class="label">Date & Time:</span>
          <span class="value">${formattedDate}</span>
        </div>
      </div>
      
      <div class="section">
        <h3>Product Details</h3>
        <div class="row">
          <span class="label">Product:</span>
          <span class="value">${transaction.product}</span>
        </div>
        ${typeVariationSection}
        ${supplierSection}
        ${skuSection}
        ${concentrateSection}
        <div class="row">
          <span class="label">Volume:</span>
          <span class="value">${litres.toFixed(3)} L</span>
        </div>
        <div class="row">
          <span class="label">Price per Litre:</span>
          <span class="value">$${pricePerL.toFixed(2)}</span>
        </div>
      </div>
      
      <div class="section">
        <h3>Payment Summary</h3>
        <div class="row">
          <span class="label">Subtotal:</span>
          <span class="value">$${subtotal.toFixed(2)}</span>
        </div>
        <div class="row">
          <span class="label">Tax (10%):</span>
          <span class="value">$${tax.toFixed(2)}</span>
        </div>
        <div class="row total">
          <span class="label">Total:</span>
          <span class="value">$${total.toFixed(2)}</span>
        </div>
      </div>
      
      <div class="section certification">
        <h3>Certification</h3>
        <p style="margin: 0 0 10px 0; font-size: 13px; color: #666;">
          This transaction was processed using an OIML/NMI compliant simulated system. 
          All measurements are accurate within regulatory standards.
        </p>
        <div class="badges">
          <span class="badge">OIML Certified</span>
          <span class="badge">NMI Compliant</span>
        </div>
      </div>
    </div>
    <div class="footer">
      <p>Thank you for using SmartPour!</p>
      <p>This is an automated receipt. Please save it for your records.</p>
    </div>
  </div>
</body>
</html>
    `.trim()
    } catch (htmlError: any) {
      console.error('Error generating email HTML:', htmlError)
      console.error('HTML error stack:', htmlError?.stack)
      throw new Error(`Failed to generate email HTML: ${htmlError?.message || 'Unknown error'}`)
    }

    console.log('Email HTML generated successfully, length:', emailHTML.length)

    // Get email service configuration
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
    // Use Resend's test domain by default (works without verification)
    // For production, verify your domain in Resend and set RESEND_FROM_EMAIL secret
    const RESEND_FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') || 'SmartPour <onboarding@resend.dev>'
    
    if (!RESEND_API_KEY) {
      // Log detailed information for debugging
      console.error('RESEND_API_KEY not configured')
      console.log('Email would be sent to:', recipientEmail)
      console.log('Transaction ID:', transactionId)
      
      // Return error instead of success when service not configured
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Email service not configured. Please set RESEND_API_KEY in Supabase Edge Function secrets.',
          details: 'Go to Supabase Dashboard → Settings → Edge Functions → Secrets and add RESEND_API_KEY',
          recipientEmail: recipientEmail, // Include for debugging (remove in production)
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Send email using Resend
    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: recipientEmail,
        subject: `SmartPour Receipt - Transaction ${transactionId.substring(0, 8)}`,
        html: emailHTML,
        // Add reply-to for better deliverability
        reply_to: 'support@smartpour.com', // Update with your support email
      }),
    })

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text()
      let errorData: any = {}
      try {
        errorData = JSON.parse(errorText)
      } catch {
        errorData = { message: errorText }
      }
      
      console.error('Resend API error:', {
        status: emailResponse.status,
        statusText: emailResponse.statusText,
        error: errorData,
        recipientEmail,
        transactionId: transactionId,
      })
      
      // Handle specific Resend errors with helpful messages
      let errorMessage = 'Failed to send email'
      let errorDetails = errorData.message || errorData.error?.message || errorText
      let isTemporary = false
      
      // Check for Cloudflare/Resend server error (500)
      if (emailResponse.status === 500) {
        const isCloudflareError = errorText.includes('Cloudflare') || errorText.includes('Internal server error') || errorText.includes('Error code 500')
        if (isCloudflareError) {
          errorMessage = 'Resend service temporarily unavailable'
          errorDetails = 'Resend API is experiencing temporary issues (Cloudflare 500 error). Please try again in a few minutes. This is not a problem with your code or configuration.'
          isTemporary = true
          console.warn('Resend API returned Cloudflare 500 error - this is a temporary Resend service issue')
        } else {
          errorMessage = 'Email service error'
          errorDetails = 'Resend API returned a 500 error. Please try again in a few minutes.'
          isTemporary = true
        }
      } else if (emailResponse.status === 403) {
        // Check for domain verification error (403)
        if (errorDetails?.includes('testing emails')) {
          errorMessage = 'Resend domain verification required'
          errorDetails = 'Resend\'s test domain can only send emails to the account owner\'s email address. To send to other recipients, please verify a domain at https://resend.com/domains and update the RESEND_FROM_EMAIL secret in Supabase.'
        } else if (errorDetails?.includes('verify')) {
          errorMessage = 'Resend domain verification required'
          errorDetails = 'Please verify your domain at https://resend.com/domains and update the RESEND_FROM_EMAIL secret in Supabase.'
        }
      }
      
      return new Response(
        JSON.stringify({ 
          success: false,
          error: errorMessage,
          details: errorDetails,
          status: emailResponse.status,
          isTemporary: isTemporary,
          resendError: errorData,
        }),
        { status: emailResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const emailData = await emailResponse.json()
    
    console.log('Email sent successfully:', {
      messageId: emailData.id,
      recipientEmail,
      transactionId: transactionId,
    })

    return new Response(
      JSON.stringify({ 
        success: true, 
        messageId: emailData.id,
        recipientEmail: recipientEmail, // Include for debugging
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    console.error('Edge Function error:', error)
    console.error('Error stack:', error?.stack)
    console.error('Error name:', error?.name)
    console.error('Error message:', error?.message)
    console.error('Error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)))
    
    // Ensure we always return a proper error response
    const errorMessage = error?.message || 'Unknown error occurred'
    const errorType = error?.name || 'Error'
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: errorMessage,
        details: error?.stack ? `Stack: ${error.stack.substring(0, 500)}` : 'Check Edge Function logs for more details',
        type: errorType,
        timestamp: new Date().toISOString(),
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})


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

    // Generate email HTML
    const emailHTML = `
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
      
      // Check for domain verification error (403)
      if (emailResponse.status === 403 && errorDetails?.includes('testing emails')) {
        errorMessage = 'Resend domain verification required'
        errorDetails = 'Resend\'s test domain can only send emails to the account owner\'s email address. To send to other recipients, please verify a domain at https://resend.com/domains and update the RESEND_FROM_EMAIL secret in Supabase.'
      } else if (emailResponse.status === 403 && errorDetails?.includes('verify')) {
        errorMessage = 'Resend domain verification required'
        errorDetails = 'Please verify your domain at https://resend.com/domains and update the RESEND_FROM_EMAIL secret in Supabase.'
      }
      
      return new Response(
        JSON.stringify({ 
          success: false,
          error: errorMessage,
          details: errorDetails,
          status: emailResponse.status,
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
    
    // Return detailed error for debugging (remove stack in production)
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error?.message || 'Unknown error occurred',
        details: 'Check Edge Function logs for more details',
        type: error?.name || 'Error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})


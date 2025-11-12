// Supabase Edge Function to send receipt emails
// This function uses Resend API for sending emails
// Setup: https://resend.com/docs/api-reference/emails/send-email

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const RESEND_FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') || 'receipts@smartpour.com';

interface ReceiptData {
  transactionId: string;
  customerEmail: string;
  productName: string;
  litres: number;
  pricePerL: number;
  amount: number;
  tax: number;
  total: number;
  datetime: string;
  mode: string;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is not configured');
    }

    const receiptData: ReceiptData = await req.json();

    // Generate HTML receipt
    const receiptHTML = generateReceiptHTML(receiptData);

    // Send email via Resend
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: receiptData.customerEmail,
        subject: `Receipt - SmartPour Transaction ${receiptData.transactionId}`,
        html: receiptHTML,
      }),
    });

    if (!resendResponse.ok) {
      const errorData = await resendResponse.json();
      throw new Error(`Resend API error: ${JSON.stringify(errorData)}`);
    }

    const result = await resendResponse.json();

    return new Response(
      JSON.stringify({ success: true, messageId: result.id }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error sending email:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Failed to send email' 
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        status: 500,
      }
    );
  }
});

function generateReceiptHTML(data: ReceiptData): string {
  const date = new Date(data.datetime).toLocaleString();
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #00bfa6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
        .section { margin: 20px 0; }
        .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #ddd; }
        .row.total { font-weight: bold; font-size: 1.2em; border-top: 2px solid #00bfa6; margin-top: 10px; padding-top: 10px; }
        .badge { display: inline-block; background: #00bfa6; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.8em; margin: 5px 5px 5px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 0.9em; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✓ Payment Successful</h1>
          <p>SmartPour Receipt</p>
        </div>
        <div class="content">
          <div class="section">
            <h3>Transaction Summary</h3>
            <div class="row">
              <span>Transaction ID:</span>
              <span>${data.transactionId}</span>
            </div>
            <div class="row">
              <span>Date & Time:</span>
              <span>${date}</span>
            </div>
          </div>
          
          <div class="section">
            <h3>Product Details</h3>
            <div class="row">
              <span>Product:</span>
              <span>${data.productName}</span>
            </div>
            <div class="row">
              <span>Volume:</span>
              <span>${data.litres.toFixed(3)} L</span>
            </div>
            <div class="row">
              <span>Price per Litre:</span>
              <span>$${data.pricePerL.toFixed(2)}</span>
            </div>
            <div class="row">
              <span>Mode:</span>
              <span>${data.mode}</span>
            </div>
          </div>
          
          <div class="section">
            <h3>Payment Summary</h3>
            <div class="row">
              <span>Subtotal:</span>
              <span>$${data.amount.toFixed(2)}</span>
            </div>
            <div class="row">
              <span>Tax (10%):</span>
              <span>$${data.tax.toFixed(2)}</span>
            </div>
            <div class="row total">
              <span>Total:</span>
              <span>$${data.total.toFixed(2)}</span>
            </div>
          </div>
          
          <div class="section">
            <h3>Certification</h3>
            <p>This transaction was processed using an OIML/NMI compliant simulated system. All measurements are accurate within regulatory standards.</p>
            <div>
              <span class="badge">OIML Certified</span>
              <span class="badge">NMI Compliant</span>
            </div>
          </div>
        </div>
        <div class="footer">
          <p>Thank you for using SmartPour!</p>
          <p>This is an automated receipt. Please keep this for your records.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}


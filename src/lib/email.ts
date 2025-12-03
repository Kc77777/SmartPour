import { supabase, isSupabaseConfigured } from './supabase';
import type { Transaction } from '../types';

/**
 * Send email receipt using Supabase Edge Function
 */
export async function sendEmailReceipt(
  transaction: Transaction,
  recipientEmail: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured, cannot send email');
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    // Log the data being sent for debugging
    console.log('Sending email with data:', {
      transaction: {
        id: transaction.id,
        datetime: transaction.datetime,
        product: transaction.product,
        litres: transaction.litres,
        pricePerL: transaction.pricePerL,
        amount: transaction.amount,
        supplier: transaction.supplier,
        manufacturerName: transaction.manufacturerName,
        sku: transaction.sku,
      },
      recipientEmail,
    });
    
    // Try to invoke Supabase Edge Function
    // Note: You need to create this Edge Function in your Supabase project
    // Build transaction object, only including defined values (remove undefined)
    const transactionData: any = {
      id: String(transaction.id || ''),
      datetime: transaction.datetime || new Date().toISOString(),
      product: String(transaction.product || ''),
      litres: Number(transaction.litres || 0),
      pricePerL: Number(transaction.pricePerL || 0),
      amount: Number(transaction.amount || 0),
    };
    
    // Add optional fields only if they exist (to avoid sending undefined)
    if (transaction.manufacturerName) transactionData.manufacturerName = String(transaction.manufacturerName);
    if (transaction.manufacturerLocation) transactionData.manufacturerLocation = String(transaction.manufacturerLocation);
    if (transaction.supplier) transactionData.supplier = String(transaction.supplier);
    if (transaction.supplierAcronym) transactionData.supplierAcronym = String(transaction.supplierAcronym);
    if (transaction.productCategory) transactionData.productCategory = String(transaction.productCategory);
    if (transaction.productType) transactionData.productType = String(transaction.productType);
    if (transaction.productVariation) transactionData.productVariation = String(transaction.productVariation);
    if (transaction.sku) transactionData.sku = String(transaction.sku);
    if (transaction.productConcentrate !== undefined && transaction.productConcentrate !== null) {
      transactionData.productConcentrate = Boolean(transaction.productConcentrate);
    }
    
    const { data, error } = await supabase.functions.invoke('send-receipt-email', {
      body: {
        transaction: transactionData,
        recipientEmail: String(recipientEmail || ''),
      },
    });

    if (error) {
      console.error('Error sending email via Edge Function:', error);
      console.error('Full error object:', JSON.stringify(error, null, 2));
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        context: error.context,
        name: error.name,
      });
      
      // Try to get response body from error if available
      let errorMessage = error.message || 'Failed to send email';
      let errorDetails: string | undefined = undefined;
      
      // Check if error has a response we can parse
      // Sometimes Supabase includes the response body in the error
      try {
        // Try to get error response data from various locations
        const errorResponse = (error as any).response || (error as any).data || error.context;
        
        if (errorResponse) {
          // Try to parse if it's a string
          if (typeof errorResponse === 'string') {
            try {
              const parsed = JSON.parse(errorResponse);
              errorMessage = parsed.error || parsed.message || errorMessage;
              errorDetails = parsed.details;
            } catch {
              errorMessage = errorResponse || errorMessage;
            }
          } else if (typeof errorResponse === 'object') {
            errorMessage = errorResponse.error || errorResponse.message || errorMessage;
            errorDetails = errorResponse.details;
          }
        }
        
        // Try context.data
        if (error.context?.data) {
          const contextData = error.context.data;
          if (typeof contextData === 'object') {
            errorMessage = contextData.error || contextData.message || errorMessage;
            errorDetails = contextData.details;
          } else if (typeof contextData === 'string') {
            try {
              const parsed = JSON.parse(contextData);
              errorMessage = parsed.error || parsed.message || errorMessage;
              errorDetails = parsed.details;
            } catch {
              errorMessage = contextData;
            }
          }
        }
        
        // Check if error itself has data property
        if (error.data) {
          if (typeof error.data === 'object') {
            errorMessage = error.data.error || error.data.message || errorMessage;
            errorDetails = error.data.details;
          }
        }
      } catch (parseError) {
        console.error('Error parsing error response:', parseError);
      }
      
      // Log the full error structure to understand it better
      console.log('Error structure:', {
        hasContext: !!error.context,
        contextKeys: error.context ? Object.keys(error.context) : [],
        contextData: error.context?.data,
        hasData: !!error.data,
        errorKeys: Object.keys(error),
        errorStatus: error.status,
      });
      
      // Handle specific status codes
      if (error.status === 503) {
        errorMessage = 'Email service not configured. Please set RESEND_API_KEY in Supabase Edge Function secrets.';
      } else if (error.status === 403) {
        // Domain verification error from Resend
        if (!errorDetails || errorDetails.includes('testing emails')) {
          errorMessage = 'Resend domain verification required';
          errorDetails = 'Resend\'s test domain can only send emails to the account owner\'s email address. To send to other recipients, please verify a domain at https://resend.com/domains and update the RESEND_FROM_EMAIL secret in Supabase.';
        }
      } else if (error.status === 500) {
        // Check if it's a Resend Cloudflare error (temporary service issue)
        // Also check error message string for Cloudflare indicators
        const errorStr = JSON.stringify(error) + (errorDetails || '') + (errorMessage || '');
        if (isTemporaryError || errorStr.includes('Cloudflare') || errorStr.includes('Internal server error') || errorStr.includes('resend.com | 500') || errorDetails?.includes('Cloudflare') || errorDetails?.includes('Internal server error') || errorDetails?.includes('Resend service temporarily')) {
          isTemporaryError = true;
          errorMessage = 'Resend service temporarily unavailable';
          errorDetails = 'Resend API is experiencing temporary issues (Cloudflare 500 error). Please try again in a few minutes. This is not a problem with your code or configuration.';
        } else {
          errorMessage = errorMessage || 'Edge Function encountered an internal error. Check Supabase logs for details.';
          if (!errorDetails) {
            errorDetails = 'The Edge Function returned a 500 error. Please check the Edge Function logs in Supabase Dashboard → Edge Functions → Logs.';
          }
        }
      }
      
      return { 
        success: false, 
        error: errorMessage,
        details: errorDetails,
      };
    }

    // Check response data for detailed error information
    if (data && typeof data === 'object') {
      if (!data.success) {
        let errorMsg = data.error || data.message || 'Failed to send email';
        let errorDetails = data.details;
        let isCloudflareError = false;
        
        // Check if error contains Cloudflare HTML (could be in error.message, error.error.message, or errorDetails)
        const errorMsgStr = typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : String(errorMsg);
        const errorDetailsStr = errorDetails ? (typeof errorDetails === 'object' ? JSON.stringify(errorDetails) : String(errorDetails)) : '';
        const dataStr = JSON.stringify(data);
        
        // Check for Cloudflare error indicators
        if (errorMsgStr.includes('Cloudflare') || errorMsgStr.includes('Internal server error') || errorMsgStr.includes('resend.com | 500') ||
            errorDetailsStr.includes('Cloudflare') || errorDetailsStr.includes('Internal server error') ||
            dataStr.includes('Cloudflare') || dataStr.includes('Internal server error') ||
            (data.error && typeof data.error === 'object' && JSON.stringify(data.error).includes('Cloudflare'))) {
          isCloudflareError = true;
          errorMsg = 'Resend service temporarily unavailable';
          errorDetails = 'Resend API is experiencing temporary issues (Cloudflare 500 error). Please try again in a few minutes. This is not a problem with your code or configuration.';
        }
        
        // Handle 403 domain verification errors (only if not Cloudflare error)
        if (!isCloudflareError && data.status === 403 && errorDetails?.includes('testing emails')) {
          errorMsg = 'Resend domain verification required';
          errorDetails = 'Resend\'s test domain can only send emails to the account owner\'s email address. To send to other recipients, please verify a domain at https://resend.com/domains and update the RESEND_FROM_EMAIL secret in Supabase.';
        }
        
        return { 
          success: false, 
          error: errorMsg,
          details: errorDetails,
        };
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('Exception sending email:', error);
    
    // Check if Edge Function doesn't exist (404)
    if (error?.message?.includes('Function not found') || error?.status === 404) {
      console.warn('Edge Function "send-receipt-email" not found. Create it in Supabase dashboard.');
      return {
        success: false,
        error: 'Email service not set up. Please create the Edge Function in Supabase.',
      };
    }
    
    return {
      success: false,
      error: error?.message || 'Failed to send email',
    };
  }
}

/**
 * Generate email HTML for receipt
 */
export function generateReceiptHTML(transaction: Transaction): string {
  const taxRate = 0.1;
  const subtotal = transaction.amount;
  const tax = subtotal * taxRate;
  const total = subtotal + tax;

  return `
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
    .section h3 { color: #00bfa6; border-bottom: 2px solid #00bfa6; padding-bottom: 5px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; }
    .label { font-weight: bold; }
    .total { font-size: 1.2em; font-weight: bold; color: #00bfa6; }
    .footer { text-align: center; margin-top: 20px; color: #666; font-size: 0.9em; }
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
          <span class="label">Subtotal:</span>
          <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="row">
          <span class="label">Tax (10%):</span>
          <span>$${tax.toFixed(2)}</span>
        </div>
        <div class="row total">
          <span>Total:</span>
          <span>$${total.toFixed(2)}</span>
        </div>
      </div>
      
      <div class="section">
        <h3>Certification</h3>
        <p>This transaction was processed using an OIML/NMI compliant simulated system. All measurements are accurate within regulatory standards.</p>
        <p><strong>OIML Certified</strong> | <strong>NMI Compliant</strong></p>
      </div>
    </div>
    <div class="footer">
      <p>Thank you for using SmartPour!</p>
      <p>This is an automated receipt. Please save it for your records.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}


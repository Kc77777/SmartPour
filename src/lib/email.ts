import { supabase, isSupabaseConfigured } from './supabase';

export interface ReceiptEmailData {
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

/**
 * Send receipt email via Supabase Edge Function
 */
export async function sendReceiptEmail(data: ReceiptEmailData): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured, email cannot be sent');
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    // Call Supabase Edge Function
    const { data: result, error } = await supabase.functions.invoke('send-receipt-email', {
      body: data,
    });

    if (error) {
      console.error('Error calling email function:', error);
      return { success: false, error: error.message || 'Failed to send email' };
    }

    if (result?.success) {
      return { success: true };
    } else {
      return { success: false, error: result?.error || 'Failed to send email' };
    }
  } catch (error: any) {
    console.error('Exception sending email:', error);
    return { success: false, error: error?.message || 'Failed to send email' };
  }
}

/**
 * Fallback: Use mailto link if email service is not available
 */
export function openMailtoReceipt(data: ReceiptEmailData): void {
  const subject = encodeURIComponent(`Receipt - SmartPour Transaction ${data.transactionId}`);
  const body = encodeURIComponent(`
Receipt - SmartPour Transaction

Transaction ID: ${data.transactionId}
Date: ${new Date(data.datetime).toLocaleString()}

Product: ${data.productName}
Volume: ${data.litres.toFixed(3)} L
Price per Litre: $${data.pricePerL.toFixed(2)}
Mode: ${data.mode}

Subtotal: $${data.amount.toFixed(2)}
Tax (10%): $${data.tax.toFixed(2)}
Total: $${data.total.toFixed(2)}

This transaction was processed using an OIML/NMI compliant simulated system.
  `);
  
  window.location.href = `mailto:${data.customerEmail}?subject=${subject}&body=${body}`;
}


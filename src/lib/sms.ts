import { supabase, isSupabaseConfigured } from './supabase';

export interface SendSMSReceiptRequest {
  txId: string;
  phone: string;
}

export interface SendSMSReceiptResponse {
  success: boolean;
  message?: string;
  messageId?: string;
  error?: string;
  demo?: boolean;
}

/**
 * Send SMS receipt
 */
export async function sendSMSReceipt(
  request: SendSMSReceiptRequest
): Promise<SendSMSReceiptResponse> {
  if (!isSupabaseConfigured()) {
    return {
      success: true,
      message: 'SMS sent (demo mode)',
      demo: true,
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke('send-sms-receipt', {
      body: request,
    });

    if (error) {
      console.error('Error sending SMS:', error);
      
      // Try to extract error details
      let errorMessage = error.message || 'Failed to send SMS';
      if (error.context?.data) {
        const errorData = error.context.data;
        if (typeof errorData === 'object' && errorData.error) {
          errorMessage = errorData.error;
        } else if (typeof errorData === 'string') {
          try {
            const parsed = JSON.parse(errorData);
            errorMessage = parsed.error || parsed.message || errorMessage;
          } catch {
            errorMessage = errorData;
          }
        }
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    return data as SendSMSReceiptResponse;
  } catch (error: any) {
    console.error('Exception sending SMS:', error);
    return {
      success: false,
      error: error?.message || 'Internal error',
    };
  }
}


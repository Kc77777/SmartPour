import { supabase, isSupabaseConfigured } from './supabase';

export interface CreatePaymentIntentRequest {
  amountEstimate: number;
  currency?: string;
  email?: string;
}

export interface CreatePaymentIntentResponse {
  success: boolean;
  clientSecret?: string;
  paymentIntentId?: string;
  error?: string;
  demo?: boolean;
}

export interface CapturePaymentRequest {
  paymentIntentId: string;
  finalAmount: number;
}

export interface CapturePaymentResponse {
  success: boolean;
  paymentIntentId?: string;
  amount?: number;
  status?: string;
  error?: string;
  message?: string;
  demo?: boolean;
}

/**
 * Create a payment intent for pre-authorization
 */
export async function createPaymentIntent(
  request: CreatePaymentIntentRequest
): Promise<CreatePaymentIntentResponse> {
  if (!isSupabaseConfigured()) {
    return {
      success: true,
      clientSecret: 'demo_client_secret_' + Date.now(),
      paymentIntentId: 'demo_pi_' + Date.now(),
      demo: true,
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke('create-payment-intent', {
      body: request,
    });

    if (error) {
      console.error('Error creating payment intent:', error);
      return {
        success: false,
        error: error.message || 'Failed to create payment intent',
      };
    }

    return data as CreatePaymentIntentResponse;
  } catch (error: any) {
    console.error('Exception creating payment intent:', error);
    return {
      success: false,
      error: error?.message || 'Internal error',
    };
  }
}

/**
 * Capture a payment intent with final amount
 */
export async function capturePayment(
  request: CapturePaymentRequest
): Promise<CapturePaymentResponse> {
  if (!isSupabaseConfigured()) {
    return {
      success: true,
      paymentIntentId: request.paymentIntentId,
      demo: true,
      message: 'Payment captured (demo mode)',
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke('capture-payment', {
      body: request,
    });

    if (error) {
      console.error('Error capturing payment:', error);
      return {
        success: false,
        error: error.message || 'Failed to capture payment',
      };
    }

    return data as CapturePaymentResponse;
  } catch (error: any) {
    console.error('Exception capturing payment:', error);
    return {
      success: false,
      error: error?.message || 'Internal error',
    };
  }
}


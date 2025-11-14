import { supabase, isSupabaseConfigured } from './supabase';
import type { Transaction } from '../types';

export interface TransactionInput {
  product_id?: string | null;
  product_name: string;
  litres: number;
  price_per_l: number;
  customer_email?: string;
  mode: 'ondemand' | 'target' | 'preset';
  k_factor: number;
  flow_lpm: number;
}

/**
 * Save a transaction to Supabase
 */
export async function saveTransaction(tx: TransactionInput): Promise<{ id: string | null; error?: string }> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured, transaction not saved to database');
    return { id: null, error: 'Supabase not configured' };
  }

  try {
    const vendorId = await getCurrentVendorId();
    console.log('Saving transaction to Supabase for vendor:', vendorId);

    const transactionData = {
      vendor_id: vendorId,
      product_id: tx.product_id || null,
      product_name: tx.product_name,
      litres: tx.litres,
      price_per_l: tx.price_per_l,
      customer_email: tx.customer_email || null,
      mode: tx.mode,
      k_factor: tx.k_factor,
      flow_lpm: tx.flow_lpm,
    };

    console.log('Transaction data:', transactionData);

    const result = await (supabase
      .from('transactions')
      .insert(transactionData as any)
      .select('id')
      .single()) as { data: { id: string } | null; error: any };

    if (result.error) {
      console.error('Error saving transaction to Supabase:', result.error);
      console.error('Error details:', {
        message: result.error.message,
        code: result.error.code,
        details: result.error.details,
        hint: result.error.hint,
      });
      return { id: null, error: result.error.message || 'Failed to save transaction' };
    }

    console.log('Transaction saved successfully with ID:', result.data?.id);
    return { id: result.data?.id || null };
  } catch (error: any) {
    console.error('Failed to save transaction:', error);
    return { id: null, error: error?.message || 'Unknown error occurred' };
  }
}

/**
 * Get current vendor ID (helper function)
 */
async function getCurrentVendorId(): Promise<string> {
  const { getCurrentVendorId: getVendorId } = await import('./supabase');
  return getVendorId();
}

/**
 * Get transactions for the current vendor with optional filters
 */
export async function getTransactions(
  vendorId: string,
  filters?: {
    startDate?: Date;
    endDate?: Date;
    product?: string;
    limit?: number;
  }
): Promise<Transaction[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    let query = supabase
      .from('transactions')
      .select('*')
      .eq('vendor_id', vendorId)
      .order('created_at', { ascending: false });

    if (filters?.startDate) {
      query = query.gte('created_at', filters.startDate.toISOString());
    }

    if (filters?.endDate) {
      query = query.lte('created_at', filters.endDate.toISOString());
    }

    if (filters?.product) {
      query = query.eq('product_name', filters.product);
    }

    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching transactions:', error);
      return [];
    }

    // Convert Supabase transaction to our Transaction type
    return (data || []).map((tx: any) => ({
      id: tx.id,
      datetime: tx.created_at,
      product: tx.product_name,
      litres: tx.litres,
      pricePerL: tx.price_per_l,
      amount: tx.amount,
      email: tx.customer_email || undefined,
    }));
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
    return [];
  }
}

/**
 * Get dashboard KPIs
 */
export async function getDashboardKPIs(
  vendorId: string,
  startDate?: Date,
  endDate?: Date
) {
  if (!isSupabaseConfigured()) {
    return {
      totalVolume: 0,
      totalRevenue: 0,
      avgLPerTx: 0,
      totalTransactions: 0,
    };
  }

  try {
    const result = await (supabase.rpc('dashboard_kpis', {
      p_vendor_id: vendorId,
      p_start_date: startDate?.toISOString() || null,
      p_end_date: endDate?.toISOString() || null,
    } as any)) as { data: any[] | null; error: any };

    if (result.error) {
      console.error('Error fetching KPIs:', result.error);
      return {
        totalVolume: 0,
        totalRevenue: 0,
        avgLPerTx: 0,
        totalTransactions: 0,
      };
    }

    const kpi = result.data?.[0] as any;
    return {
      totalVolume: Number(kpi?.total_l || 0),
      totalRevenue: Number(kpi?.total_revenue || 0),
      avgLPerTx: Number(kpi?.avg_l_per_tx || 0),
      totalTransactions: Number(kpi?.tx_count || 0),
    };
  } catch (error) {
    console.error('Failed to fetch KPIs:', error);
    return {
      totalVolume: 0,
      totalRevenue: 0,
      avgLPerTx: 0,
      totalTransactions: 0,
    };
  }
}

/**
 * Get daily time series data
 */
export async function getDailySeries(
  vendorId: string,
  startDate?: Date,
  endDate?: Date
) {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const result = await (supabase.rpc('series_by_day', {
      p_vendor_id: vendorId,
      p_start_date: startDate?.toISOString() || null,
      p_end_date: endDate?.toISOString() || null,
    } as any)) as { data: any[] | null; error: any };

    if (result.error) {
      console.error('Error fetching daily series:', result.error);
      return [];
    }

    return (result.data || []).map((item: any) => ({
      date: item.dt,
      revenue: Number(item.revenue || 0),
      litres: Number(item.litres || 0),
    }));
  } catch (error) {
    console.error('Failed to fetch daily series:', error);
    return [];
  }
}

/**
 * Get litres by product
 */
export async function getLitresByProduct(
  vendorId: string,
  startDate?: Date,
  endDate?: Date
) {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const result = await (supabase.rpc('litres_by_product', {
      p_vendor_id: vendorId,
      p_start_date: startDate?.toISOString() || null,
      p_end_date: endDate?.toISOString() || null,
    } as any)) as { data: any[] | null; error: any };

    if (result.error) {
      console.error('Error fetching litres by product:', result.error);
      return [];
    }

    return (result.data || []).map((item: any) => ({
      product: item.product_name,
      litres: Number(item.total_litres || 0),
      transactionCount: Number(item.tx_count || 0),
    }));
  } catch (error) {
    console.error('Failed to fetch litres by product:', error);
    return [];
  }
}


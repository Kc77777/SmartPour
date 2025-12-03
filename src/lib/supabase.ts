import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key not found. Using fallback mode.');
}

// Create Supabase client
export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
);

// Helper to check if Supabase is configured
export const isSupabaseConfigured = (): boolean => {
  return !!supabaseUrl && !!supabaseAnonKey && supabaseUrl !== 'https://placeholder.supabase.co';
};

// Helper to get current vendor ID (for demo, returns default vendor)
// In production, this should get from auth user's vendor_users relationship
export const getCurrentVendorId = async (): Promise<string> => {
  // For demo: return default vendor ID
  // In production: query vendor_users table based on auth.uid()
  if (!isSupabaseConfigured()) {
    return '00000000-0000-0000-0000-000000000001';
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // Fallback to demo vendor for unauthenticated users
      return '00000000-0000-0000-0000-000000000001';
    }

    // Get user's vendor
    const result = await supabase
      .from('vendor_users')
      .select('vendor_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (result.error) {
      console.error('Error fetching vendor user:', result.error);
      return '00000000-0000-0000-0000-000000000001';
    }

    const vendorUser = result.data as { vendor_id: string } | null;
    return (vendorUser?.vendor_id as string) || '00000000-0000-0000-0000-000000000001';
  } catch (error) {
    console.error('Error getting vendor ID:', error);
    return '00000000-0000-0000-0000-000000000001';
  }
};

// Helper to get products for current vendor
export const getProducts = async (vendorId: string): Promise<Array<{
  id: string;
  name: string;
  price_per_l: number;
  k_factor: number;
  manufacturer_name: string | null;
  manufacturer_location: string | null;
  product_category: string | null;
  product_type: string | null;
  product_variation: string | null;
  supplier: string | null;
  supplier_acronym: string | null;
  sku: string | null;
  product_concentrate: boolean;
}>> => {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const { data, error } = await supabase
    .from('products')
    .select('id, name, price_per_l, k_factor, manufacturer_name, manufacturer_location, product_category, product_type, product_variation, supplier, supplier_acronym, sku, product_concentrate')
    .eq('vendor_id', vendorId)
    .eq('is_active', true)
    .order('product_category, product_type, name');

  if (error) {
    console.error('Error fetching products:', error);
    return [];
  }

  return (data as Array<{
    id: string;
    name: string;
    price_per_l: number;
    k_factor: number;
    manufacturer_name: string | null;
    manufacturer_location: string | null;
    product_category: string | null;
    product_type: string | null;
    product_variation: string | null;
    supplier: string | null;
    supplier_acronym: string | null;
  }>) || [];
};


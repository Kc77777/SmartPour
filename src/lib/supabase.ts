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
}>> => {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const { data, error } = await supabase
    .from('products')
    .select('id, name, price_per_l, k_factor')
    .eq('vendor_id', vendorId)
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('Error fetching products:', error);
    return [];
  }

  return (data as Array<{
    id: string;
    name: string;
    price_per_l: number;
    k_factor: number;
  }>) || [];
};


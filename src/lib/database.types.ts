// Generated Supabase types
// Run: npx supabase gen types typescript --project-id your-project-id > src/lib/database.types.ts
// Or use the Supabase CLI to generate these types automatically

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      vendors: {
        Row: {
          id: string;
          name: string;
          contact_email: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_email?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          contact_email?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      vendor_users: {
        Row: {
          id: string;
          user_id: string;
          vendor_id: string;
          role: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          vendor_id: string;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          vendor_id?: string;
          role?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          vendor_id: string;
          name: string;
          price_per_l: number;
          k_factor: number;
          is_active: boolean;
          manufacturer_name: string | null;
          manufacturer_location: string | null;
          product_category: string | null;
          product_type: string | null;
          product_variation: string | null;
          supplier: string | null;
          supplier_acronym: string | null;
          sku: string | null;
          product_concentrate: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          vendor_id: string;
          name: string;
          price_per_l: number;
          k_factor?: number;
          is_active?: boolean;
          manufacturer_name?: string | null;
          manufacturer_location?: string | null;
          product_category?: string | null;
          product_type?: string | null;
          product_variation?: string | null;
          supplier?: string | null;
          supplier_acronym?: string | null;
          sku?: string | null;
          product_concentrate?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          vendor_id?: string;
          name?: string;
          price_per_l?: number;
          k_factor?: number;
          is_active?: boolean;
          manufacturer_name?: string | null;
          manufacturer_location?: string | null;
          product_category?: string | null;
          product_type?: string | null;
          product_variation?: string | null;
          supplier?: string | null;
          supplier_acronym?: string | null;
          sku?: string | null;
          product_concentrate?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          vendor_id: string;
          product_id: string | null;
          product_name: string;
          litres: number;
          price_per_l: number;
          amount: number;
          customer_email: string | null;
          mode: string;
          k_factor: number;
          flow_lpm: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          vendor_id: string;
          product_id?: string | null;
          product_name: string;
          litres: number;
          price_per_l: number;
          customer_email?: string | null;
          mode: string;
          k_factor: number;
          flow_lpm: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          vendor_id?: string;
          product_id?: string | null;
          product_name?: string;
          litres?: number;
          price_per_l?: number;
          customer_email?: string | null;
          mode?: string;
          k_factor?: number;
          flow_lpm?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      dashboard_kpis: {
        Args: {
          p_vendor_id: string;
          p_start_date?: string | null;
          p_end_date?: string | null;
        };
        Returns: {
          total_l: number | null;
          total_revenue: number | null;
          tx_count: number;
          avg_l_per_tx: number | null;
        }[];
      };
      series_by_day: {
        Args: {
          p_vendor_id: string;
          p_start_date?: string | null;
          p_end_date?: string | null;
        };
        Returns: {
          dt: string;
          litres: number | null;
          revenue: number | null;
        }[];
      };
      litres_by_product: {
        Args: {
          p_vendor_id: string;
          p_start_date?: string | null;
          p_end_date?: string | null;
        };
        Returns: {
          product_name: string;
          total_litres: number | null;
          tx_count: number;
        }[];
      };
    };
  };
}


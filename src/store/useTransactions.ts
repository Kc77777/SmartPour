import { create } from 'zustand';
import type { Transaction } from '../types';
import { getTransactions } from '../lib/transactions';
import { supabase, isSupabaseConfigured, getCurrentVendorId } from '../lib/supabase';

interface TransactionStore {
  rows: Transaction[];
  isLoading: boolean;
  vendorId: string | null;
  add: (tx: Omit<Transaction, 'id'>, productId?: string | null) => Promise<Transaction>;
  clear: () => void;
  loadTransactions: (vendorId?: string) => Promise<void>;
  setupRealtime: (vendorId: string) => void;
  stopRealtime: () => void;
}

let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;

export const useTransactions = create<TransactionStore>((set, get) => ({
  rows: [],
  isLoading: false,
  vendorId: null,
  
  add: async (tx) => {
    // Create local transaction immediately for UI responsiveness
    const localTx: Transaction = {
      ...tx,
      id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
    
    // Add to local state immediately
    set((state) => ({ rows: [localTx, ...state.rows] }));
    
    // Note: Supabase save is now handled in Simulator component
    // to pass mode, k_factor, and flow_lpm
    
    return localTx;
  },
  
  clear: () => {
    set({ rows: [] });
    if (realtimeChannel) {
      realtimeChannel.unsubscribe();
      realtimeChannel = null;
    }
  },
  
  loadTransactions: async (vendorIdParam?: string) => {
    if (!isSupabaseConfigured()) {
      return;
    }
    
    set({ isLoading: true });
    
    try {
      const vendorId = vendorIdParam || await getCurrentVendorId();
      const transactions = await getTransactions(vendorId);
      
      set({
        rows: transactions,
        vendorId,
        isLoading: false,
      });
      
      // Setup real-time subscriptions
      get().setupRealtime(vendorId);
    } catch (error) {
      console.error('Failed to load transactions:', error);
      set({ isLoading: false });
    }
  },
  
  setupRealtime: (vendorId: string) => {
    if (!isSupabaseConfigured() || realtimeChannel) {
      return;
    }
    
    // Stop existing channel if any
    get().stopRealtime();
    
    // Create new channel for real-time updates
    realtimeChannel = supabase
      .channel(`transactions:${vendorId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'transactions',
          filter: `vendor_id=eq.${vendorId}`,
        },
        (payload) => {
          const newTx = payload.new as any;
          const transaction: Transaction = {
            id: newTx.id,
            datetime: newTx.created_at,
            product: newTx.product_name,
            litres: newTx.litres,
            pricePerL: newTx.price_per_l,
            amount: newTx.amount,
            email: newTx.customer_email || undefined,
            mode: newTx.mode || undefined,
          };
          
          // Add to state if not already present
          set((state) => {
            const exists = state.rows.some((t) => t.id === transaction.id);
            if (exists) {
              return state;
            }
            return {
              rows: [transaction, ...state.rows],
            };
          });
        }
      )
      .subscribe();
  },
  
  stopRealtime: () => {
    if (realtimeChannel) {
      realtimeChannel.unsubscribe();
      realtimeChannel = null;
    }
  },
}));


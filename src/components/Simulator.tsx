import React, { useState, useEffect, useRef } from 'react';
import { simulatePour, stopPour, isPouring } from '../lib/engine';
import { useTransactions } from '../store/useTransactions';
import { ReceiptModal } from './ReceiptModal';
import { getProducts, getCurrentVendorId, isSupabaseConfigured } from '../lib/supabase';
import type { PourConfig, PourState, Transaction, Product } from '../types';
import './Simulator.css';

// Fallback products for when Supabase is not configured
const FALLBACK_PRODUCTS: Product[] = [
  { id: 'water', name: 'Purified Water', pricePerL: 0.50, kFactor: 1.0 },
  { id: 'detergent', name: 'Eco Detergent', pricePerL: 3.50, kFactor: 1.2 },
  { id: 'shampoo', name: 'Organic Shampoo', pricePerL: 5.00, kFactor: 1.1 },
  { id: 'conditioner', name: 'Natural Conditioner', pricePerL: 5.50, kFactor: 1.1 },
  { id: 'soap', name: 'Liquid Soap', pricePerL: 2.50, kFactor: 1.15 },
];

export const Simulator: React.FC = () => {
  const [product, setProduct] = useState<string>(FALLBACK_PRODUCTS[0].id);
  const [mode, setMode] = useState<'on-demand' | 'target' | 'preset'>('on-demand');
  const [flowLpm, setFlowLpm] = useState<number>(2.0);
  const [kFactor, setKFactor] = useState<number>(1.0);
  const [targetL, setTargetL] = useState<number>(1.0);
  const [presetL, setPresetL] = useState<number>(0.5);
  const [email, setEmail] = useState<string>('');
  const [emailError, setEmailError] = useState<string>('');
  const [pourState, setPourState] = useState<PourState>({
    volume: 0,
    amount: 0,
    time: 0,
    isPouring: false,
  });
  const [showReceipt, setShowReceipt] = useState<boolean>(false);
  const [currentTx, setCurrentTx] = useState<Transaction | null>(null);
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [productIdMap, setProductIdMap] = useState<Map<string, string>>(new Map());
  const transactionCreatedRef = useRef<boolean>(false);

  const addTransaction = useTransactions((state) => state.add);

  const selectedProduct = products.find((p) => p.id === product) || products[0];

  // Load products from Supabase on mount
  useEffect(() => {
    const loadProducts = async () => {
      if (isSupabaseConfigured()) {
        try {
          const vendorId = await getCurrentVendorId();
          const dbProducts = await getProducts(vendorId);
          
          if (dbProducts.length > 0) {
            // Convert Supabase products to our Product type
            const convertedProducts: Product[] = dbProducts.map((p: { id: string; name: string; price_per_l: number; k_factor: number }) => ({
              id: p.id,
              name: p.name,
              pricePerL: p.price_per_l,
              kFactor: p.k_factor,
            }));
            setProducts(convertedProducts);
            setProduct(convertedProducts[0].id); // Set first product as selected
            
            // Create map of product names to IDs
            const map = new Map<string, string>();
            dbProducts.forEach((p: { id: string; name: string }) => {
              map.set(p.name, p.id);
            });
            setProductIdMap(map);
          }
        } catch (error) {
          console.error('Failed to load products from Supabase:', error);
          // Keep fallback products
        }
      }
    };
    
    loadProducts();
  }, []);

  useEffect(() => {
    // Update kFactor when product changes
    setKFactor(selectedProduct.kFactor);
  }, [product, selectedProduct]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (isPouring()) {
        stopPour();
      }
    };
  }, []);

  const validateEmail = (emailValue: string): boolean => {
    if (!emailValue.trim()) {
      setEmailError('Email is required');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailValue)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleStart = () => {
    // Validate email
    if (!validateEmail(email)) {
      return;
    }

    // Reset transaction created flag for new pour session
    transactionCreatedRef.current = false;

    const config: PourConfig = {
      product: selectedProduct.name,
      mode,
      flowLpm,
      kFactor,
      pricePerL: selectedProduct.pricePerL,
      targetL: mode === 'target' ? targetL : undefined,
      presetL: mode === 'preset' ? presetL : undefined,
      email: email.trim(),
    };

    simulatePour(config, async (state) => {
      setPourState(state); // Update state with new values from engine
      
      // If pouring stopped and transaction not yet created, create it
      if (!state.isPouring && state.volume > 0 && !transactionCreatedRef.current) {
        transactionCreatedRef.current = true;
        
        // Get product ID from map if available
        const productId = productIdMap.get(selectedProduct.name) || null;
        
        const tx = await addTransaction({
          datetime: new Date().toISOString(),
          product: selectedProduct.name,
          litres: state.volume,
          pricePerL: selectedProduct.pricePerL,
          amount: state.volume * selectedProduct.pricePerL,
          email: email.trim(),
        });
        
        // Also save to Supabase with full transaction data
        if (isSupabaseConfigured()) {
          try {
            const { saveTransaction } = await import('../lib/transactions');
            const result = await saveTransaction({
              product_id: productId,
              product_name: selectedProduct.name,
              litres: state.volume,
              price_per_l: selectedProduct.pricePerL,
              customer_email: email.trim(),
              mode: mode === 'on-demand' ? 'ondemand' : mode === 'target' ? 'target' : 'preset',
              k_factor: kFactor,
              flow_lpm: flowLpm,
            });
            
            if (result.id) {
              console.log('✅ Transaction saved to Supabase:', result.id);
            } else {
              console.error('❌ Failed to save transaction to Supabase:', result.error);
              // Show error to user (you can add a toast notification here)
              alert(`Warning: Transaction was created locally but failed to save to database.\nError: ${result.error}`);
            }
          } catch (error: any) {
            console.error('❌ Exception saving transaction to Supabase:', error);
            alert(`Warning: Transaction was created locally but failed to save to database.\nError: ${error?.message || 'Unknown error'}`);
          }
        } else {
          console.warn('⚠️ Supabase not configured - transaction saved locally only');
        }
        
        setCurrentTx(tx);
        setShowReceipt(true);
      }
    });
  };

  const handleStop = () => {
    // stopPour() will trigger the callback which will create the transaction
    // We don't need to create it here to avoid duplicates
    stopPour();
  };

  const handleReset = () => {
    stopPour();
    transactionCreatedRef.current = false;
    setPourState({
      volume: 0,
      amount: 0,
      time: 0,
      isPouring: false,
    });
    setEmailError('');
    setCurrentTx(null);
    setShowReceipt(false);
  };

  const handleEmailReceipt = () => {
    setShowReceipt(false);
    setCurrentTx(null);
    // Don't reset here, let user manually reset if needed
  };

  const handleCloseReceipt = () => {
    setShowReceipt(false);
    setCurrentTx(null);
  };

  const progress = mode === 'target' && targetL > 0 
    ? Math.min((pourState.volume / targetL) * 100, 100)
    : mode === 'preset' && presetL > 0
    ? Math.min((pourState.volume / presetL) * 100, 100)
    : 0;

  const statusClass = pourState.isPouring ? 'pouring' : pourState.volume > 0 ? 'stopped' : 'idle';

  return (
    <div className="simulator">
      <div className="simulator-container">
        <div className="simulator-header">
          <h1>SmartPour Simulator</h1>
          <p className="simulator-subtitle">OIML/NMI Compliant Refilling System</p>
        </div>

        <div className="simulator-grid">
          <div className="simulator-controls glass-card">
            <h2>Controls</h2>
            
            <div className="control-group">
              <label className="label">Product</label>
              <select
                className="select-field"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                disabled={pourState.isPouring}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (${p.pricePerL.toFixed(2)}/L)
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label className="label">Mode</label>
              <select
                className="select-field"
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
                disabled={pourState.isPouring}
              >
                <option value="on-demand">On-Demand</option>
                <option value="target">Target Volume</option>
                <option value="preset">Pre-Set Volume</option>
              </select>
            </div>

            {mode === 'target' && (
              <div className="control-group">
                <label className="label">Target Volume (L)</label>
                <input
                  type="number"
                  className="input-field"
                  value={targetL}
                  onChange={(e) => setTargetL(parseFloat(e.target.value) || 0)}
                  min="0.1"
                  step="0.1"
                  disabled={pourState.isPouring}
                />
              </div>
            )}

            {mode === 'preset' && (
              <div className="control-group">
                <label className="label">Pre-Set Volume (L)</label>
                <input
                  type="number"
                  className="input-field"
                  value={presetL}
                  onChange={(e) => setPresetL(parseFloat(e.target.value) || 0)}
                  min="0.1"
                  step="0.1"
                  disabled={pourState.isPouring}
                />
              </div>
            )}

            <div className="control-group">
              <label className="label">Flow Rate (L/min)</label>
              <input
                type="number"
                className="input-field"
                value={flowLpm}
                onChange={(e) => setFlowLpm(parseFloat(e.target.value) || 0)}
                min="0.1"
                max="10"
                step="0.1"
                disabled={pourState.isPouring}
              />
            </div>

            <div className="control-group">
              <label className="label">K-Factor</label>
              <input
                type="number"
                className="input-field"
                value={kFactor}
                onChange={(e) => setKFactor(parseFloat(e.target.value) || 0)}
                min="0.1"
                max="5"
                step="0.1"
                disabled={pourState.isPouring}
              />
            </div>

            <div className="control-group">
              <label className="label">
                Email <span className="required-asterisk">*</span>
              </label>
              <input
                type="email"
                className={`input-field ${emailError ? 'input-error' : ''}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) {
                    validateEmail(e.target.value);
                  }
                }}
                onBlur={(e) => validateEmail(e.target.value)}
                placeholder="customer@example.com"
                disabled={pourState.isPouring}
                required
              />
              {emailError && <div className="error-message">{emailError}</div>}
            </div>

            <div className="control-actions">
              {!pourState.isPouring ? (
                <button 
                  className="btn-primary" 
                  onClick={handleStart}
                  disabled={!email.trim() || !!emailError}
                >
                  Start Pouring
                </button>
              ) : (
                <button className="btn-danger" onClick={handleStop}>
                  Stop Pouring
                </button>
              )}
              <button className="btn-secondary" onClick={handleReset} disabled={pourState.isPouring}>
                Reset
              </button>
            </div>
          </div>

          <div className="simulator-metrics glass-card">
            <div className="metrics-header">
              <h2>Live Metrics</h2>
              {pourState.isPouring && (
                <span className="live-indicator">
                  <span className="live-dot"></span>
                  LIVE
                </span>
              )}
            </div>
            
            <div className="status-indicator-container">
              <span className={`status-indicator ${statusClass}`}>
                {pourState.isPouring ? 'Pouring' : pourState.volume > 0 ? 'Stopped' : 'Idle'}
              </span>
            </div>

            <div className="metrics-grid">
              <div className={`metric-card ${pourState.isPouring ? 'metric-live' : ''}`}>
                <div className="metric-label">Volume</div>
                <div className="metric-value" key={`vol-${pourState.volume}`}>
                  {pourState.volume.toFixed(3)} L
                </div>
                {pourState.isPouring && (
                  <div className="metric-trend">
                    <span className="trend-up">↑ Increasing</span>
                  </div>
                )}
              </div>
              <div className={`metric-card ${pourState.isPouring ? 'metric-live' : ''}`}>
                <div className="metric-label">Amount</div>
                <div className="metric-value" key={`amt-${pourState.amount}`}>
                  ${pourState.amount.toFixed(2)}
                </div>
                {pourState.isPouring && (
                  <div className="metric-trend">
                    <span className="trend-up">↑ Increasing</span>
                  </div>
                )}
              </div>
              <div className={`metric-card ${pourState.isPouring ? 'metric-live' : ''}`}>
                <div className="metric-label">Time</div>
                <div className="metric-value" key={`time-${Math.floor(pourState.time)}`}>
                  {pourState.time.toFixed(1)}s
                </div>
                {pourState.isPouring && (
                  <div className="metric-trend">
                    <span className="trend-up">↑ Counting</span>
                  </div>
                )}
              </div>
            </div>

            {(mode === 'target' || mode === 'preset') && (
              <div className="progress-container">
                <div className="progress-label">
                  Progress: {progress.toFixed(1)}%
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="product-info">
              <h3>Product Information</h3>
              <div className="product-details">
                <div className="product-detail-item">
                  <span>Product:</span>
                  <span>{selectedProduct.name}</span>
                </div>
                <div className="product-detail-item">
                  <span>Price:</span>
                  <span>${selectedProduct.pricePerL.toFixed(2)}/L</span>
                </div>
                <div className="product-detail-item">
                  <span>Flow Rate:</span>
                  <span>{flowLpm.toFixed(1)} L/min</span>
                </div>
                <div className="product-detail-item">
                  <span>K-Factor:</span>
                  <span>{kFactor.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ReceiptModal
        tx={currentTx}
        isOpen={showReceipt}
        emailTo={email || currentTx?.email}
        onEmail={handleEmailReceipt}
        onClose={handleCloseReceipt}
      />
    </div>
  );
};


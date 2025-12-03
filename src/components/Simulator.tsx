import React, { useState, useEffect, useRef } from 'react';
import { simulatePour, stopPour, isPouring } from '../lib/engine';
import { useTransactions } from '../store/useTransactions';
import { ReceiptModal } from './ReceiptModal';
import { getProducts, getCurrentVendorId, isSupabaseConfigured } from '../lib/supabase';
import { createPaymentIntent, capturePayment } from '../lib/payment';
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
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string>('');
  const [sessionTransactions, setSessionTransactions] = useState<Transaction[]>([]); // Track all transactions in current session
  const [sessionTotal, setSessionTotal] = useState<number>(0); // Total amount for current session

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
            const convertedProducts: Product[] = dbProducts.map((p: { 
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
            }) => ({
              id: p.id,
              name: p.name,
              pricePerL: p.price_per_l,
              kFactor: p.k_factor,
              manufacturerName: p.manufacturer_name || undefined,
              manufacturerLocation: p.manufacturer_location || undefined,
              productCategory: p.product_category || undefined,
              productType: p.product_type || undefined,
              productVariation: p.product_variation || undefined,
              supplier: p.supplier || undefined,
              supplierAcronym: p.supplier_acronym || undefined,
              sku: p.sku || undefined,
              productConcentrate: p.product_concentrate || false,
            }));
            
            // Remove duplicates: same product name + same manufacturer/supplier
            const seen = new Set<string>();
            const uniqueProducts: Product[] = [];
            
            for (const product of convertedProducts) {
              // Create a unique key: name + manufacturer/supplier
              const manufacturer = (product.supplier || product.manufacturerName || '').toLowerCase().trim();
              const productName = product.name.toLowerCase().trim();
              const uniqueKey = `${productName}|||${manufacturer}`;
              
              if (!seen.has(uniqueKey)) {
                seen.add(uniqueKey);
                uniqueProducts.push(product);
              } else {
                console.log(`Removed duplicate product: ${product.name} - ${manufacturer || 'No manufacturer'}`);
              }
            }
            
            setProducts(uniqueProducts);
            setProduct(uniqueProducts[0].id); // Set first product as selected
            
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
    // Email is optional - only validate format if provided
    if (!emailValue.trim()) {
      setEmailError(''); // No error if empty (optional)
      return true;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailValue)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleStart = async () => {
    // Validate email format if provided (email is optional)
    if (!validateEmail(email)) {
      return;
    }

    // Reset transaction created flag for new pour (but keep payment hold)
    transactionCreatedRef.current = false;
    setPaymentStatus('');
    
    // If no payment hold exists, create one (first pour of session)
    if (!paymentIntentId) {

    // Estimate amount for payment pre-authorization (higher estimate for multi-item sessions)
    const baseEstimate = mode === 'target' 
      ? targetL * selectedProduct.pricePerL
      : mode === 'preset'
      ? presetL * selectedProduct.pricePerL
      : selectedProduct.pricePerL * 5; // Default estimate for on-demand
    
    // Add buffer for multiple items (estimate 3 items max)
    const estimatedAmount = baseEstimate * 2.5; // 2.5x buffer to cover multiple items

    // Create payment intent for pre-authorization
    try {
      setPaymentStatus('Creating payment hold...');
      const paymentResult = await createPaymentIntent({
        amountEstimate: estimatedAmount,
        currency: 'usd',
        email: email.trim() || undefined, // Email is optional
      });

      if (paymentResult.success && paymentResult.paymentIntentId) {
        setPaymentIntentId(paymentResult.paymentIntentId);
        setPaymentStatus(paymentResult.demo ? 'Payment hold created (demo mode)' : 'Payment hold created');
        setSessionTransactions([]); // Reset session transactions for new session
        setSessionTotal(0);
      } else {
        console.warn('Failed to create payment intent:', paymentResult.error);
        setPaymentStatus(`Warning: ${paymentResult.error || 'Payment hold failed - continuing in demo mode'}`);
        // Continue anyway in demo mode
      }
    } catch (error: any) {
      console.error('Error creating payment intent:', error);
      setPaymentStatus('Warning: Payment hold failed - continuing in demo mode');
      // Continue anyway in demo mode
    }
    }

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
          manufacturerName: selectedProduct.manufacturerName,
          manufacturerLocation: selectedProduct.manufacturerLocation,
          supplier: selectedProduct.supplier,
          supplierAcronym: selectedProduct.supplierAcronym,
          productCategory: selectedProduct.productCategory,
          productType: selectedProduct.productType,
          productVariation: selectedProduct.productVariation,
          sku: selectedProduct.sku,
          productConcentrate: selectedProduct.productConcentrate,
        });
        
        // Also save to Supabase with full transaction data
        let savedTxId = tx.id;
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
              savedTxId = result.id; // Use saved transaction ID if available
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

        // Add transaction to session (don't capture payment yet)
        const updatedTransactions = [...sessionTransactions, tx];
        const updatedTotal = sessionTotal + tx.amount;
        
        setSessionTransactions(updatedTransactions);
        setSessionTotal(updatedTotal);
        
        // Update payment status to show session info
        setPaymentStatus(paymentIntentId 
          ? `Payment on hold. Session: ${updatedTransactions.length} item${updatedTransactions.length > 1 ? 's' : ''} | Total: $${updatedTotal.toFixed(2)}`
          : 'Demo mode - no payment hold');
        
        // Don't show receipt after each pour - only show on session completion
        // setCurrentTx(tx);
        // setShowReceipt(true);
      }
    });
  };

  const handleStop = () => {
    // stopPour() will trigger the callback which will create the transaction
    // We don't need to create it here to avoid duplicates
    stopPour();
  };

  const handleCompletePayment = async () => {
    if (!paymentIntentId) {
      alert('No payment hold found. Please start a new session.');
      return;
    }

    if (sessionTransactions.length === 0) {
      alert('No transactions to complete. Please add items first.');
      return;
    }

    try {
      setPaymentStatus('Capturing payment...');
      const finalAmount = sessionTotal;
      const captureResult = await capturePayment({
        paymentIntentId,
        finalAmount,
      });

      if (captureResult.success) {
        setPaymentStatus(captureResult.demo 
          ? `Payment captured (demo mode) - Total: $${finalAmount.toFixed(2)}` 
          : `Payment captured: $${finalAmount.toFixed(2)}`);
        
        // Show final receipt with all session transactions
        // Combine all products with their manufacturers for multi-item sessions
        const firstTx = sessionTransactions[0];
        
        // Build product list with manufacturers for multi-item sessions
        let productDisplay = '';
        if (sessionTransactions.length === 1) {
          productDisplay = firstTx.product;
        } else {
          // Combine all products with their manufacturers
          productDisplay = sessionTransactions.map(t => {
            const manufacturer = t.supplier || t.manufacturerName || '';
            return manufacturer ? `${t.product} (${manufacturer})` : t.product;
          }).join(', ');
        }
        
        // Get unique manufacturers from all transactions
        const uniqueManufacturers = new Set<string>();
        const manufacturersWithAcronyms = new Map<string, string>();
        const manufacturerDetails = new Map<string, { supplier?: string; manufacturerName?: string; location?: string }>();
        
        sessionTransactions.forEach(t => {
          const manufacturer = t.supplier || t.manufacturerName || '';
          if (manufacturer) {
            const mfgKey = manufacturer.toLowerCase();
            uniqueManufacturers.add(mfgKey);
            if (t.supplierAcronym && !manufacturersWithAcronyms.has(mfgKey)) {
              manufacturersWithAcronyms.set(mfgKey, t.supplierAcronym);
            }
            if (!manufacturerDetails.has(mfgKey)) {
              manufacturerDetails.set(mfgKey, {
                supplier: t.supplier,
                manufacturerName: t.manufacturerName,
                location: t.manufacturerLocation,
              });
            }
          }
        });
        
        // Combine all unique manufacturers for display
        const manufacturerArray = Array.from(uniqueManufacturers);
        const allManufacturers = manufacturerArray.map(mfgKey => {
          const details = manufacturerDetails.get(mfgKey);
          const name = details?.supplier || details?.manufacturerName || mfgKey;
          const acronym = manufacturersWithAcronyms.get(mfgKey);
          return acronym ? `${name} (${acronym})` : name;
        }).join(', ');
        
        // Use first transaction's manufacturer for single manufacturer, or combined string for multiple
        const primaryManufacturer = manufacturerArray[0] || '';
        const primarySupplierAcronym = primaryManufacturer ? manufacturersWithAcronyms.get(primaryManufacturer) : undefined;
        
        // Find the transaction with the primary manufacturer to get full details
        const primaryTx = sessionTransactions.find(t => {
          const mfg = (t.supplier || t.manufacturerName || '').toLowerCase();
          return mfg === primaryManufacturer;
        }) || firstTx;
        
        // For multiple different manufacturers, combine them in supplier field
        const combinedSupplier = manufacturerArray.length > 1 ? allManufacturers : (primaryTx.supplier || primaryTx.manufacturerName || undefined);
        
        const finalTransaction: Transaction = {
          id: firstTx?.id || `session-${Date.now()}`,
          datetime: new Date().toISOString(),
          product: productDisplay,
          litres: sessionTransactions.reduce((sum, t) => sum + t.litres, 0),
          pricePerL: sessionTransactions.length === 1 ? firstTx.pricePerL : 0,
          amount: finalAmount,
          email: firstTx?.email,
          // Include manufacturer/supplier info - use primary manufacturer or combine if multiple different ones
          manufacturerName: primaryManufacturer ? (primaryTx.manufacturerName || primaryTx.supplier || undefined) : undefined,
          manufacturerLocation: primaryTx?.manufacturerLocation,
          supplier: combinedSupplier || (primaryManufacturer ? (primaryTx.supplier || primaryTx.manufacturerName || undefined) : undefined),
          supplierAcronym: manufacturerArray.length === 1 ? primarySupplierAcronym : undefined, // Don't show acronym if multiple manufacturers
          productCategory: primaryTx?.productCategory,
          productType: primaryTx?.productType,
          productVariation: primaryTx?.productVariation,
          sku: primaryTx?.sku,
          productConcentrate: primaryTx?.productConcentrate,
        };
        
        setCurrentTx(finalTransaction);
        setShowReceipt(true);
        
        // Don't auto-reset - let user close receipt manually
        // They can then start a new session if needed
      } else {
        console.warn('Failed to capture payment:', captureResult.error);
        setPaymentStatus(`Capture failed: ${captureResult.error || 'Unknown error'}`);
        alert(`Failed to capture payment: ${captureResult.error || 'Unknown error'}`);
      }
    } catch (error: any) {
      console.error('Error capturing payment:', error);
      setPaymentStatus('Capture failed - demo mode only');
      alert(`Error capturing payment: ${error?.message || 'Unknown error'}`);
    }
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
    setPaymentIntentId(null);
    setPaymentStatus('');
    setSessionTransactions([]);
    setSessionTotal(0);
  };

  const handleEmailReceipt = () => {
    setShowReceipt(false);
    setCurrentTx(null);
    // Reset session after email/SMS is sent - session is complete
    handleReset();
  };

  const handleCloseReceipt = () => {
    setShowReceipt(false);
    setCurrentTx(null);
    // Also reset session when receipt is closed after payment completion
    if (sessionTransactions.length > 0) {
      handleReset();
    }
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
                {products.map((p) => {
                  // Remove duplicates: if supplier and manufacturerName are the same, only show one
                  const supplierName = p.supplier || p.manufacturerName || null;
                  const hasBoth = !!p.supplier && !!p.manufacturerName;
                  const areSame = hasBoth && p.supplier.toLowerCase() === p.manufacturerName.toLowerCase();
                  
                  // Check if supplier/manufacturer is already in product name
                  const productNameLower = p.name?.toLowerCase() || '';
                  const supplierNameLower = supplierName?.toLowerCase() || '';
                  const isInProductName = supplierName && productNameLower.includes(supplierNameLower);
                  
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {supplierName && !isInProductName && ` - ${supplierName}`}
                      {p.supplierAcronym && ` (${p.supplierAcronym})`}
                      {` - $${p.pricePerL.toFixed(2)}/L`}
                    </option>
                  );
                })}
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
                Email (Optional)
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
                placeholder="customer@example.com (optional)"
                disabled={pourState.isPouring}
              />
              {emailError && <div className="error-message">{emailError}</div>}
            </div>

            <div className="control-actions">
              {!pourState.isPouring ? (
                <>
                  {!paymentIntentId && (
                    <button 
                      className="btn-primary" 
                      onClick={handleStart}
                      disabled={!!emailError}
                    >
                      Start Session & Pour
                    </button>
                  )}
                  {paymentIntentId && (
                    <button 
                      className="btn-primary" 
                      onClick={handleStart}
                      disabled={!!emailError}
                    >
                      Add Another Item
                    </button>
                  )}
                </>
              ) : (
                <button className="btn-danger" onClick={handleStop}>
                  Stop Pouring
                </button>
              )}
              <button className="btn-secondary" onClick={handleReset} disabled={pourState.isPouring}>
                Cancel Session
              </button>
            </div>
            {paymentStatus && (
              <div className="payment-status" style={{ marginTop: '10px', padding: '8px', fontSize: '13px', color: paymentStatus.includes('failed') || paymentStatus.includes('Warning') ? '#ff6b6b' : '#00bfa6' }}>
                {paymentStatus}
              </div>
            )}
            {paymentIntentId && sessionTransactions.length > 0 && !pourState.isPouring && (
              <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(0, 191, 166, 0.1)', borderRadius: '8px', border: '1px solid rgba(0, 191, 166, 0.3)' }}>
                <div style={{ marginBottom: '8px', fontSize: '14px', fontWeight: 600 }}>
                  Session Summary
                </div>
                <div style={{ fontSize: '13px', marginBottom: '8px', color: '#ccc' }}>
                  Items: {sessionTransactions.length} | Total: ${sessionTotal.toFixed(2)}
                </div>
                <button 
                  className="btn-primary" 
                  onClick={handleCompletePayment}
                  style={{ width: '100%' }}
                >
                  Complete Payment & Finish Session
                </button>
              </div>
            )}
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


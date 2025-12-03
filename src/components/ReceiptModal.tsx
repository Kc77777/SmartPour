import React, { useState } from 'react';
import type { Transaction } from '../types';
import { sendEmailReceipt } from '../lib/email';
import { sendSMSReceipt } from '../lib/sms';
import './ReceiptModal.css';

interface ReceiptModalProps {
  tx: Transaction | null;
  isOpen: boolean;
  emailTo?: string;
  onEmail: () => void;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  tx,
  isOpen,
  emailTo,
  onEmail,
  onClose,
}) => {
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [isSendingSMS, setIsSendingSMS] = useState(false);
  const [smsStatus, setSmsStatus] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen || !tx) return null;

  const taxRate = 0.1; // 10% tax
  const subtotal = tx.amount;
  const tax = subtotal * taxRate;
  const total = subtotal + tax;

  const handleEmail = async () => {
    const recipientEmail = emailTo || tx.email;
    if (!recipientEmail) {
      setEmailStatus({ success: false, message: 'No email address provided' });
      return;
    }

    setIsSendingEmail(true);
    setEmailStatus(null);

    try {
      const result = await sendEmailReceipt(tx, recipientEmail);
      
      if (result.success) {
        setEmailStatus({ success: true, message: 'Receipt sent successfully!' });
        // Call onEmail callback after a delay to show success message
        setTimeout(() => {
          onEmail();
        }, 1500);
      } else {
        // Show detailed error message - format for display
        let errorMsg = result.error || 'Failed to send email';
        if (result.details) {
          // Show details on a new line for better readability
          errorMsg = `${errorMsg}\n\n${result.details}`;
        }
        setEmailStatus({ success: false, message: errorMsg });
      }
    } catch (error: any) {
      console.error('Error sending email:', error);
      console.error('Error details:', error);
      
      // Extract more details from error
      let errorMessage = error?.message || 'An error occurred';
      if (error?.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error?.context?.data?.error) {
        errorMessage = error.context.data.error;
      }
      
      setEmailStatus({ success: false, message: errorMessage });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleSMS = async () => {
    if (!phoneNumber.trim()) {
      setSmsStatus({ success: false, message: 'Please enter a phone number' });
      return;
    }

    // Validate phone format (basic)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    const cleanPhone = phoneNumber.replace(/\s/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      setSmsStatus({ success: false, message: 'Invalid phone number format. Please use format: +61XXXXXXXX' });
      return;
    }

    if (!tx) {
      setSmsStatus({ success: false, message: 'No transaction data' });
      return;
    }

    setIsSendingSMS(true);
    setSmsStatus(null);

    try {
      // Use transaction ID from tx (could be local ID or Supabase ID)
      const txId = tx.id;
      const result = await sendSMSReceipt({
        txId,
        phone: cleanPhone,
      });

      if (result.success) {
        setSmsStatus({ 
          success: true, 
          message: result.demo ? 'SMS sent (demo mode)' : 'SMS receipt sent successfully!' 
        });
        // Call onEmail callback after a delay to show success message and finish session
        setTimeout(() => {
          onEmail();
        }, 1500);
      } else {
        setSmsStatus({ success: false, message: result.error || 'Failed to send SMS' });
      }
    } catch (error: any) {
      console.error('Error sending SMS:', error);
      setSmsStatus({ success: false, message: error?.message || 'An error occurred' });
    } finally {
      setIsSendingSMS(false);
    }
  };

  return (
    <div className="receipt-modal-overlay" onClick={onClose}>
      <div className="receipt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="receipt-modal-header">
          <div className="receipt-success-icon">✓</div>
          <h2>Payment Successful</h2>
          <button className="receipt-close-btn" onClick={onClose}>×</button>
        </div>

        <div className="receipt-modal-body">
          <div className="receipt-section">
            <h3>Transaction Summary</h3>
            <div className="receipt-grid">
              <div className="receipt-item">
                <span className="receipt-label">Transaction ID</span>
                <span className="receipt-value">{tx.id}</span>
              </div>
              <div className="receipt-item">
                <span className="receipt-label">Date & Time</span>
                <span className="receipt-value">{new Date(tx.datetime).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="receipt-section">
            <h3>Product Details</h3>
            <div className="receipt-grid">
              <div className="receipt-item" style={{ gridColumn: '1 / -1', marginBottom: '8px' }}>
                <span className="receipt-label" style={{ fontSize: '16px', fontWeight: 700 }}>Product Name</span>
                <span className="receipt-value" style={{ fontSize: '18px', fontWeight: 600, color: '#00bfa6' }}>
                  {tx.product}
                </span>
              </div>
              
              {/* Manufacturer/Supplier - Always show prominently */}
              {/* Only show if we have supplier/manufacturer info and it's different from product name */}
              {(() => {
                const supplierName = tx.supplier || tx.manufacturerName || null;
                const productNameLower = tx.product?.toLowerCase() || '';
                const supplierNameLower = supplierName?.toLowerCase() || '';
                
                // Don't show if supplier is already in product name
                const isDuplicate = supplierName && productNameLower.includes(supplierNameLower);
                
                // Also check if supplier and manufacturerName are the same (avoid duplicates)
                const hasSupplier = !!tx.supplier;
                const hasManufacturerName = !!tx.manufacturerName;
                const areSame = hasSupplier && hasManufacturerName && tx.supplier.toLowerCase() === tx.manufacturerName.toLowerCase();
                
                if (!supplierName || isDuplicate) return null;
                
                return (
                  <div className="receipt-item" style={{ gridColumn: '1 / -1', padding: '12px', background: 'rgba(0, 191, 166, 0.1)', borderRadius: '6px', border: '1px solid rgba(0, 191, 166, 0.3)', marginBottom: '12px' }}>
                    <span className="receipt-label" style={{ fontWeight: 700, color: '#00bfa6', fontSize: '14px' }}>Manufacturer / Supplier</span>
                    <span className="receipt-value" style={{ fontWeight: 600, fontSize: '16px', display: 'block', marginTop: '6px' }}>
                      {supplierName}
                      {tx.supplierAcronym && <span style={{ color: '#999', fontSize: '14px', marginLeft: '6px' }}>({tx.supplierAcronym})</span>}
                    </span>
                    {tx.manufacturerLocation && (
                      <div style={{ fontSize: '12px', color: '#999', marginTop: '6px' }}>
                        📍 {tx.manufacturerLocation}
                      </div>
                    )}
                  </div>
                );
              })()}

              {(tx.productType || tx.productVariation) && (
                <div className="receipt-item">
                  <span className="receipt-label">Type & Variation</span>
                  <span className="receipt-value">
                    {tx.productType || ''}
                    {tx.productType && tx.productVariation && ' - '}
                    {tx.productVariation || ''}
                  </span>
                </div>
              )}
              
              {tx.sku && (
                <div className="receipt-item">
                  <span className="receipt-label">SKU</span>
                  <span className="receipt-value" style={{ fontFamily: 'monospace' }}>{tx.sku}</span>
                </div>
              )}
              
              {tx.productConcentrate !== undefined && (
                <div className="receipt-item">
                  <span className="receipt-label">Concentrate</span>
                  <span className="receipt-value">{tx.productConcentrate ? 'Yes' : 'No'}</span>
                </div>
              )}
              
              <div className="receipt-item">
                <span className="receipt-label">Volume</span>
                <span className="receipt-value">{tx.litres.toFixed(3)} L</span>
              </div>
              
              {tx.pricePerL > 0 && (
                <div className="receipt-item">
                  <span className="receipt-label">Price per Litre</span>
                  <span className="receipt-value">${tx.pricePerL.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="receipt-section">
            <h3>Technical Details</h3>
            <div className="receipt-grid">
              <div className="receipt-item">
                <span className="receipt-label">Flow Rate</span>
                <span className="receipt-value">Variable</span>
              </div>
              <div className="receipt-item">
                <span className="receipt-label">K-Factor</span>
                <span className="receipt-value">Calibrated</span>
              </div>
            </div>
          </div>

          <div className="receipt-section">
            <h3>Payment Summary</h3>
            <div className="receipt-payment-summary">
              <div className="receipt-item receipt-item-total">
                <span className="receipt-label">Subtotal</span>
                <span className="receipt-value">${subtotal.toFixed(2)}</span>
              </div>
              <div className="receipt-item receipt-item-total">
                <span className="receipt-label">Tax (10%)</span>
                <span className="receipt-value">${tax.toFixed(2)}</span>
              </div>
              <div className="receipt-item receipt-item-total receipt-total">
                <span className="receipt-label">Total</span>
                <span className="receipt-value">${total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="receipt-section receipt-certification">
            <h3>Certification</h3>
            <p className="receipt-cert-text">
              This transaction was processed using an OIML/NMI compliant simulated system.
              All measurements are accurate within regulatory standards.
            </p>
            <div className="receipt-cert-badges">
              <span className="receipt-badge">OIML Certified</span>
              <span className="receipt-badge">NMI Compliant</span>
            </div>
          </div>
        </div>

        <div className="receipt-modal-footer">
          {emailStatus && (
            <div className={`email-status ${emailStatus.success ? 'email-success' : 'email-error'}`}>
              {emailStatus.success ? '✓ ' : '✗ '}
              {emailStatus.message}
            </div>
          )}
          {smsStatus && (
            <div className={`email-status ${smsStatus.success ? 'email-success' : 'email-error'}`}>
              {smsStatus.success ? '✓ ' : '✗ '}
              {smsStatus.message}
            </div>
          )}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
              Phone Number (Optional - for SMS Receipt):
            </label>
            <input
              type="tel"
              className="input-field"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+614XXXXXXXX (optional)"
              disabled={isSendingSMS}
              style={{ width: '100%', marginBottom: '8px' }}
            />
            <button 
              className="btn-primary" 
              onClick={handleSMS}
              disabled={isSendingSMS || !phoneNumber.trim()}
              style={{ width: '100%' }}
            >
              {isSendingSMS ? 'Sending SMS...' : 'Send SMS Receipt'}
            </button>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', textAlign: 'center', marginBottom: '12px' }}>
            Receipt is optional - you can close this window anytime
          </div>
          <div className="btn-group">
            <button className="btn-secondary" onClick={onClose}>
              Skip Receipt
            </button>
            {emailTo && (
              <button 
                className="btn-primary" 
                onClick={handleEmail}
                disabled={isSendingEmail}
              >
                {isSendingEmail ? 'Sending...' : 'Email Receipt'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};


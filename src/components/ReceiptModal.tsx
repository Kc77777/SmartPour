import React, { useState } from 'react';
import type { Transaction } from '../types';
import { sendEmailReceipt } from '../lib/email';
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
          // If details is long, show it on a new line, otherwise append
          errorMsg = result.details.length > 50 
            ? `${errorMsg}\n\n${result.details}` 
            : `${errorMsg}: ${result.details}`;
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
              <div className="receipt-item">
                <span className="receipt-label">Product</span>
                <span className="receipt-value">{tx.product}</span>
              </div>
              <div className="receipt-item">
                <span className="receipt-label">Volume</span>
                <span className="receipt-value">{tx.litres.toFixed(3)} L</span>
              </div>
              <div className="receipt-item">
                <span className="receipt-label">Price per Litre</span>
                <span className="receipt-value">${tx.pricePerL.toFixed(2)}</span>
              </div>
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
          <div className="btn-group">
            <button className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button 
              className="btn-primary" 
              onClick={handleEmail}
              disabled={isSendingEmail}
            >
              {isSendingEmail ? 'Sending...' : 'Email Receipt'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


import React, { useState } from 'react';
import type { Transaction } from '../types';
import { sendReceiptEmail, openMailtoReceipt } from '../lib/email';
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
  const [isSending, setIsSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });

  if (!isOpen || !tx) return null;

  const taxRate = 0.1; // 10% tax
  const subtotal = tx.amount;
  const tax = subtotal * taxRate;
  const total = subtotal + tax;

  const handleEmail = async () => {
    const recipientEmail = emailTo || tx.email;
    if (!recipientEmail) {
      setEmailStatus({ type: 'error', message: 'No email address provided' });
      return;
    }

    setIsSending(true);
    setEmailStatus({ type: null, message: '' });

    try {
      // Get mode from transaction (default to 'ondemand' if not available)
      const transactionMode = tx.mode || 'ondemand';
      
      const result = await sendReceiptEmail({
        transactionId: tx.id,
        customerEmail: recipientEmail,
        productName: tx.product,
        litres: tx.litres,
        pricePerL: tx.pricePerL,
        amount: subtotal,
        tax: tax,
        total: total,
        datetime: tx.datetime,
        mode: transactionMode,
      });

      if (result.success) {
        setEmailStatus({ type: 'success', message: 'Receipt sent successfully!' });
        onEmail();
        // Clear status after 3 seconds
        setTimeout(() => {
          setEmailStatus({ type: null, message: '' });
        }, 3000);
      } else {
        // Fallback to mailto if email service fails
        console.warn('Email service failed, using mailto fallback:', result.error);
        openMailtoReceipt({
          transactionId: tx.id,
          customerEmail: recipientEmail,
          productName: tx.product,
          litres: tx.litres,
          pricePerL: tx.pricePerL,
          amount: subtotal,
          tax: tax,
          total: total,
          datetime: tx.datetime,
          mode: transactionMode,
        });
        setEmailStatus({ type: 'success', message: 'Opening email client...' });
        onEmail();
      }
    } catch (error: any) {
      console.error('Error sending email:', error);
      // Fallback to mailto
      openMailtoReceipt({
        transactionId: tx.id,
        customerEmail: recipientEmail,
        productName: tx.product,
        litres: tx.litres,
        pricePerL: tx.pricePerL,
        amount: subtotal,
        tax: tax,
        total: total,
        datetime: tx.datetime,
        mode: tx.mode || 'ondemand',
      });
      setEmailStatus({ type: 'success', message: 'Opening email client...' });
      onEmail();
    } finally {
      setIsSending(false);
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
          <div className="receipt-footer-buttons">
            <button className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button 
              className="btn-primary" 
              onClick={handleEmail}
              disabled={isSending}
            >
              {isSending ? 'Sending...' : 'Email Receipt'}
            </button>
          </div>
          {emailStatus.type && (
            <div className={`receipt-email-status ${emailStatus.type}`}>
              {emailStatus.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


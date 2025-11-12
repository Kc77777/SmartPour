import React, { useMemo } from 'react';
import { useTransactions } from '../store/useTransactions';
import { downloadCSV } from '../lib/csv';
import { Dashboard } from './Dashboard';
import './VendorView.css';

export const VendorView: React.FC = () => {
  const transactions = useTransactions((state) => state.rows);

  const allTransactions = useMemo(() => {
    // Remove duplicates by ID (safety net - should not be needed with the fix in Simulator)
    const uniqueTransactions = Array.from(
      new Map(transactions.map((tx) => [tx.id, tx])).values()
    );
    
    return uniqueTransactions.sort(
      (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime()
    );
  }, [transactions]);

  const handleExportCSV = () => {
    downloadCSV(transactions);
  };

  return (
    <div className="vendor-view">
      <div className="vendor-view-header">
        <div>
          <h1>Vendor Console</h1>
          <p className="vendor-view-subtitle">Admin Dashboard & Transaction Management</p>
        </div>
        <button className="btn-primary" onClick={handleExportCSV}>
          Export All CSV
        </button>
      </div>

      <div className="vendor-view-grid">
        <div className="vendor-view-main">
          <div className="vendor-view-section glass-card">
            <div className="vendor-view-section-header">
              <h2>Live Transactions</h2>
              <span className="transaction-count">{transactions.length} transactions</span>
            </div>
            <div className="transaction-table-container">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Date/Time</th>
                    <th>Product</th>
                    <th>Volume (L)</th>
                    <th>Price/L</th>
                    <th>Amount</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {allTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-state">
                        No transactions yet. Start the simulator to generate transactions.
                      </td>
                    </tr>
                  ) : (
                    allTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td>{new Date(tx.datetime).toLocaleString()}</td>
                        <td>{tx.product}</td>
                        <td>{tx.litres.toFixed(3)}</td>
                        <td>${tx.pricePerL.toFixed(2)}</td>
                        <td>${tx.amount.toFixed(2)}</td>
                        <td>{tx.email || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="vendor-view-sidebar">
          <Dashboard embed={true} />
        </div>
      </div>
    </div>
  );
};


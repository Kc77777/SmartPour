import React, { useMemo, useState, useEffect } from 'react';
import { useTransactions } from '../store/useTransactions';
import { downloadCSV } from '../lib/csv';
import { getCurrentVendorId, isSupabaseConfigured } from '../lib/supabase';
import { getDashboardKPIs, getDailySeries, getLitresByProduct } from '../lib/transactions';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import './Dashboard.css';

interface DashboardProps {
  embed?: boolean;
}

type DateFilter = '7d' | '30d' | '90d' | 'all';

export const Dashboard: React.FC<DashboardProps> = ({ embed = false }) => {
  const transactions = useTransactions((state) => state.rows);
  const loadTransactions = useTransactions((state) => state.loadTransactions);
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [supabaseMetrics, setSupabaseMetrics] = useState<{
    totalVolume: number;
    totalRevenue: number;
    avgLPerTx: number;
    totalTransactions: number;
  } | null>(null);
  const [supabaseDailySeries, setSupabaseDailySeries] = useState<Array<{ date: string; revenue: number }>>([]);
  const [supabaseLitresByProduct, setSupabaseLitresByProduct] = useState<Array<{ product: string; litres: number }>>([]);
  
  // Load transactions and vendor ID on mount
  useEffect(() => {
    const initialize = async () => {
      if (isSupabaseConfigured()) {
        const id = await getCurrentVendorId();
        setVendorId(id);
        await loadTransactions(id);
      }
    };
    initialize();
  }, [loadTransactions]);
  
  // Load Supabase data when filters change
  useEffect(() => {
    const loadSupabaseData = async () => {
      if (!isSupabaseConfigured() || !vendorId) {
        return;
      }
      
      try {
        // Calculate date range
        let startDate: Date | undefined;
        let endDate: Date | undefined = new Date();
        
        if (dateFilter !== 'all') {
          const daysAgo = dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : 90;
          startDate = new Date(endDate.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        }
        
        // Load KPIs
        const kpis = await getDashboardKPIs(vendorId, startDate, endDate);
        setSupabaseMetrics(kpis);
        
        // Load daily series
        const daily = await getDailySeries(vendorId, startDate, endDate);
        setSupabaseDailySeries(daily.map((item: { date: string; revenue: number }) => ({
          date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          revenue: item.revenue || 0,
        })));
        
        // Load litres by product
        const byProduct = await getLitresByProduct(vendorId, startDate, endDate);
        setSupabaseLitresByProduct(byProduct.map((item: { product: string; litres: number }) => ({
          product: item.product,
          litres: item.litres || 0,
        })));
      } catch (error) {
        console.error('Error loading Supabase data:', error);
      }
    };
    
    loadSupabaseData();
  }, [vendorId, dateFilter]);

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const daysAgo = dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : 90;
      const cutoffDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      filtered = filtered.filter((tx) => new Date(tx.datetime) >= cutoffDate);
    }

    // Product filter
    if (productFilter !== 'all') {
      filtered = filtered.filter((tx) => tx.product === productFilter);
    }

    return filtered;
  }, [transactions, dateFilter, productFilter]);

  const products = useMemo(() => {
    const uniqueProducts = Array.from(new Set(transactions.map((tx) => tx.product)));
    return uniqueProducts;
  }, [transactions]);

  // Use Supabase metrics if available, otherwise fall back to local calculations
  const metrics = useMemo(() => {
    if (isSupabaseConfigured() && supabaseMetrics) {
      return {
        totalVolume: supabaseMetrics.totalVolume,
        totalRevenue: supabaseMetrics.totalRevenue,
        avgLPerTx: supabaseMetrics.avgLPerTx,
        totalTransactions: supabaseMetrics.totalTransactions,
      };
    }
    
    // Fallback to local calculations
    const totalVolume = filteredTransactions.reduce((sum, tx) => sum + tx.litres, 0);
    const totalRevenue = filteredTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    const avgLPerTx = filteredTransactions.length > 0 ? totalVolume / filteredTransactions.length : 0;
    const totalTransactions = filteredTransactions.length;

    return {
      totalVolume,
      totalRevenue,
      avgLPerTx,
      totalTransactions,
    };
  }, [filteredTransactions, supabaseMetrics]);

  // Use Supabase data if available, otherwise fall back to local calculations
  const litresByProduct = useMemo(() => {
    if (isSupabaseConfigured() && supabaseLitresByProduct.length > 0) {
      return supabaseLitresByProduct
        .filter(item => productFilter === 'all' || item.product === productFilter)
        .map(item => ({ product: item.product, litres: item.litres }));
    }
    
    // Fallback to local calculations
    const productMap = new Map<string, number>();
    filteredTransactions.forEach((tx) => {
      const current = productMap.get(tx.product) || 0;
      productMap.set(tx.product, current + tx.litres);
    });

    return Array.from(productMap.entries())
      .map(([product, litres]) => ({ product, litres: Number(litres.toFixed(2)) }))
      .sort((a, b) => b.litres - a.litres);
  }, [filteredTransactions, supabaseLitresByProduct, productFilter]);

  const revenueTrend = useMemo(() => {
    if (isSupabaseConfigured() && supabaseDailySeries.length > 0) {
      return supabaseDailySeries.slice(-30);
    }
    
    // Fallback to local calculations
    const dayMap = new Map<string, number>();
    filteredTransactions.forEach((tx) => {
      const date = new Date(tx.datetime).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      const current = dayMap.get(date) || 0;
      dayMap.set(date, current + tx.amount);
    });

    return Array.from(dayMap.entries())
      .map(([date, revenue]) => ({ date, revenue: Number(revenue.toFixed(2)) }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-30); // Last 30 days
  }, [filteredTransactions, supabaseDailySeries]);

  const topProducts = useMemo(() => {
    return litresByProduct.slice(0, 5);
  }, [litresByProduct]);

  const recentTransactions = useMemo(() => {
    // Remove duplicates by ID (in case any slip through)
    const uniqueTransactions = Array.from(
      new Map(filteredTransactions.map((tx) => [tx.id, tx])).values()
    );
    
    return uniqueTransactions
      .sort((a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime())
      .slice(0, 10);
  }, [filteredTransactions]);

  const handleExportCSV = () => {
    downloadCSV(filteredTransactions);
  };

  return (
    <div className={`dashboard ${embed ? 'dashboard-embed' : ''}`}>
      <div className="dashboard-header">
        <div>
          <h1>Vendor Dashboard</h1>
          <p className="dashboard-subtitle">Real-time Analytics & Insights</p>
        </div>
        <button className="btn-primary" onClick={handleExportCSV}>
          Export CSV
        </button>
      </div>

      <div className="dashboard-filters">
        <div className="filter-group">
          <label className="label">Date Range</label>
          <select
            className="select-field"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateFilter)}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="label">Product</label>
          <select
            className="select-field"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
          >
            <option value="all">All Products</option>
            {products.map((product) => (
              <option key={product} value={product}>
                {product}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="dashboard-kpis">
        <div className="kpi-card glass-card">
          <div className="kpi-label">Total Volume</div>
          <div className="kpi-value">{metrics.totalVolume.toFixed(2)} L</div>
        </div>
        <div className="kpi-card glass-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value">${metrics.totalRevenue.toFixed(2)}</div>
        </div>
        <div className="kpi-card glass-card">
          <div className="kpi-label">Avg L/Transaction</div>
          <div className="kpi-value">{metrics.avgLPerTx.toFixed(2)} L</div>
        </div>
        <div className="kpi-card glass-card">
          <div className="kpi-label">Total Transactions</div>
          <div className="kpi-value">{metrics.totalTransactions}</div>
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="chart-card glass-card">
          <h3>Litres by Product</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={litresByProduct}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="product" stroke="var(--color-text-secondary)" />
              <YAxis stroke="var(--color-text-secondary)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--color-text)',
                }}
              />
              <Legend />
              <Bar dataKey="litres" fill="var(--color-accent)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card glass-card">
          <h3>Revenue Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" stroke="var(--color-text-secondary)" />
              <YAxis stroke="var(--color-text-secondary)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--color-text)',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="var(--color-accent)"
                strokeWidth={2}
                dot={{ fill: 'var(--color-accent)', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="dashboard-tables">
        <div className="table-card glass-card">
          <h3>Top Products (by Litres)</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Total Litres</th>
                  <th>Transactions</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((item) => {
                  const count = filteredTransactions.filter((tx) => tx.product === item.product).length;
                  return (
                    <tr key={item.product}>
                      <td>{item.product}</td>
                      <td>{item.litres.toFixed(2)} L</td>
                      <td>{count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="table-card glass-card">
          <h3>Recent Transactions</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date/Time</th>
                  <th>Product</th>
                  <th>Volume</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{new Date(tx.datetime).toLocaleString()}</td>
                    <td>{tx.product}</td>
                    <td>{tx.litres.toFixed(3)} L</td>
                    <td>${tx.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};


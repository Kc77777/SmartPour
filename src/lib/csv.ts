import type { Transaction } from '../types';

export function toCSV(rows: Transaction[]): string {
  if (rows.length === 0) {
    return '';
  }

  const headers = ['ID', 'Date/Time', 'Product', 'Litres', 'Price/L', 'Amount', 'Email'];
  const csvRows = [headers.join(',')];

  for (const row of rows) {
    const values = [
      row.id,
      row.datetime,
      `"${row.product}"`,
      row.litres.toFixed(3),
      row.pricePerL.toFixed(2),
      row.amount.toFixed(2),
      row.email || '',
    ];
    csvRows.push(values.join(','));
  }

  return csvRows.join('\n');
}

export function downloadCSV(rows: Transaction[]): void {
  const csv = toCSV(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `smartpour-transactions-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}


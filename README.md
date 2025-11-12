# SmartPour - OIML/NMI Simulated Refilling System

A modern, production-ready React + TypeScript web application for simulating and managing a sustainable refilling system. Features a dark glass UI design inspired by Figma, with real-time simulation, analytics dashboard, and vendor management.

## 🚀 Supabase Integration

SmartPour now includes full Supabase integration for:
- **Database**: PostgreSQL with Row-Level Security
- **Real-time**: Live dashboard updates via Supabase subscriptions
- **Auth Ready**: Multi-vendor support with user authentication
- **Scalable**: Serverless architecture, no backend to maintain

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for setup instructions.

## 🎯 Features

### Simulator
- **Product Selection**: Choose from multiple products (Water, Detergent, Shampoo, etc.)
- **Pouring Modes**: On-Demand, Target Volume, Pre-Set Volume
- **Flow Control**: Adjustable flow rate (L/min) and K-Factor
- **Live Metrics**: Real-time volume, amount, and time tracking
- **Progress Bar**: Visual progress indicator for target/preset modes
- **Receipt Modal**: Professional payment receipt with OIML/NMI compliance badges
- **Email Integration**: Optional email receipt delivery

### Dashboard
- **Real-time Analytics**: Total volume, revenue, average L/transaction, transaction count
- **Date Range Filters**: 7 days, 30 days, 90 days, All time
- **Product Filters**: Filter by specific products
- **Visualizations**: 
  - Bar chart for litres by product
  - Line chart for revenue trends
- **Data Tables**: Top products and recent transactions
- **CSV Export**: Export filtered data to CSV

### Vendor View
- **Live Transaction Table**: Complete transaction history
- **Embedded Dashboard**: Integrated analytics view
- **CSV Export**: Export all transactions

## 🛠️ Tech Stack

- **React 19** + **TypeScript**
- **Vite** - Build tool and dev server
- **Zustand** - State management
- **Recharts** - Data visualization
- **CSS Modules** - Component-scoped styling (no Tailwind)
- **Modern CSS** - Custom properties, gradients, glass morphism

## 📁 Project Structure

```
smartpour/
├── src/
│   ├── components/
│   │   ├── Simulator.tsx          # Main simulator component
│   │   ├── Simulator.css
│   │   ├── ReceiptModal.tsx       # Payment receipt modal
│   │   ├── ReceiptModal.css
│   │   ├── Dashboard.tsx          # Analytics dashboard
│   │   ├── Dashboard.css
│   │   ├── VendorView.tsx         # Vendor admin console
│   │   └── VendorView.css
│   ├── store/
│   │   └── useTransactions.ts     # Zustand store for transactions
│   ├── lib/
│   │   ├── engine.ts              # Pour simulation engine
│   │   └── csv.ts                 # CSV export utility
│   ├── types/
│   │   └── index.ts               # TypeScript type definitions
│   ├── App.tsx                    # Main app with navigation
│   ├── App.css
│   ├── main.tsx                   # Entry point
│   └── index.css                  # Global styles and design system
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to `http://localhost:5173`

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## 🎨 Design System

The application uses a custom design system with CSS variables:

- **Colors**: Dark glass theme with teal accent (#00bfa6)
- **Typography**: Inter and Plus Jakarta Sans fonts
- **Spacing**: 4px base grid system
- **Border Radius**: 8px (sm), 12px (md), 16px (lg), 20px (xl)
- **Shadows**: Layered shadows for depth and elevation
- **Transitions**: Smooth 150ms-350ms transitions

## 📊 Key Components

### Simulator
The main simulator allows users to:
- Select products and configure pouring parameters
- Start/stop pouring with real-time metrics
- View progress bars for target/preset modes
- Generate transactions and receipts

### Receipt Modal
Displays a professional receipt with:
- Transaction summary
- Product details
- Technical details
- Payment summary (subtotal, tax, total)
- OIML/NMI certification badges
- Email receipt functionality

### Dashboard
Provides analytics including:
- KPI cards (Volume, Revenue, Avg L/Tx, Transactions)
- Bar chart for litres by product
- Line chart for revenue trends
- Top products table
- Recent transactions table
- Date and product filters
- CSV export

### Vendor View
Admin console featuring:
- Complete transaction table
- Embedded dashboard
- CSV export for all data

## 🔧 Configuration

### Products
Edit the `PRODUCTS` array in `src/components/Simulator.tsx` to add/modify products:

```typescript
const PRODUCTS: Product[] = [
  { id: 'water', name: 'Purified Water', pricePerL: 0.50, kFactor: 1.0 },
  // Add more products...
];
```

### Tax Rate
Modify the tax rate in `src/components/ReceiptModal.tsx`:

```typescript
const taxRate = 0.1; // 10% tax
```

## 📝 License

This project is a demonstration application for OIML/NMI compliance simulation.

## 🤝 Contributing

This is a demo project. Feel free to fork and modify for your needs.

---

Built with ❤️ using React, TypeScript, and Vite

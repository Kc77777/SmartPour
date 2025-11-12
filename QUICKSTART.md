# Quick Start Guide - Running SmartPour

## Overview

This project has:
- **Frontend**: React + TypeScript app (runs locally)
- **Backend**: Supabase (cloud service - no local server needed)

## Prerequisites

- Node.js 18+ installed
- npm or yarn installed
- A Supabase account (free tier works fine)

## Step 1: Install Dependencies (if not already done)

```bash
npm install
```

## Step 2: Set Up Supabase Backend

Since this project uses Supabase as the backend, you need to:

### 2.1 Create a Supabase Project

1. Go to https://supabase.com and sign up/login
2. Click "New Project"
3. Fill in your project details and wait ~2 minutes for it to be ready

### 2.2 Run Database Migration

1. In your Supabase dashboard, go to **SQL Editor**
2. Open the file: `supabase/migrations/001_initial_schema.sql`
3. Copy the entire SQL content and paste it into the SQL Editor
4. Click **Run** to execute the migration
5. Verify tables were created in **Table Editor**

### 2.3 Get API Credentials

1. In Supabase dashboard, go to **Settings > API**
2. Copy:
   - **Project URL** (e.g., `https://abcdefghijklmnop.supabase.co`)
   - **anon/public key** (starts with `eyJhbGci...`)

### 2.4 Configure Environment Variables

1. Create a `.env` file in the project root:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

## Step 3: Run the Frontend

```bash
npm run dev
```

The app will start at: **http://localhost:5173**

## Step 4: Test the Application

1. Open http://localhost:5173 in your browser
2. Go to the **Simulator** tab
3. Create a transaction by pouring a product
4. Check the **Dashboard** - it should show your transaction
5. Check Supabase **Table Editor** - you should see the transaction in the `transactions` table

## Running Without Supabase (Fallback Mode)

If you don't want to set up Supabase right now, the app will work in **fallback mode**:
- It uses local state (Zustand store) instead of Supabase
- Data is stored in browser memory (lost on refresh)
- Real-time features won't work
- Just run `npm run dev` without the `.env` file

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Troubleshooting

### Frontend won't start
- Make sure Node.js 18+ is installed: `node --version`
- Delete `node_modules` and `package-lock.json`, then run `npm install`

### Transactions not showing in Dashboard
- Check browser console for errors
- Verify Supabase credentials in `.env` file
- Check Supabase Table Editor to see if transactions are being saved
- Restart dev server after creating `.env` file

### Real-time updates not working
- Verify Supabase project is active
- Check browser console for subscription errors
- Make sure real-time is enabled in Supabase dashboard

## Project Structure

```
smartpour/
├── src/              # Frontend React app
├── supabase/         # Database migrations
├── .env              # Environment variables (create this)
├── .env.example      # Environment variable template
└── package.json      # Dependencies and scripts
```

## Next Steps

- See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for detailed Supabase setup
- See [README.md](./README.md) for full project documentation


import { useState } from 'react';
import { Simulator } from './components/Simulator';
import { Dashboard } from './components/Dashboard';
import { VendorView } from './components/VendorView';
import './App.css';

type View = 'simulator' | 'dashboard' | 'vendor';

function App() {
  const [currentView, setCurrentView] = useState<View>('simulator');

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-content">
          <div className="app-brand">
            <h1>SmartPour</h1>
            <p className="app-subtitle">OIML/NMI Simulated System</p>
          </div>
          <nav className="app-nav">
            <button
              className={`nav-button ${currentView === 'simulator' ? 'active' : ''}`}
              onClick={() => setCurrentView('simulator')}
            >
              Simulator
            </button>
            <button
              className={`nav-button ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setCurrentView('dashboard')}
            >
              Dashboard
            </button>
            <button
              className={`nav-button ${currentView === 'vendor' ? 'active' : ''}`}
              onClick={() => setCurrentView('vendor')}
            >
              Vendor View
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {currentView === 'simulator' && <Simulator />}
        {currentView === 'dashboard' && <Dashboard />}
        {currentView === 'vendor' && <VendorView />}
      </main>
    </div>
  );
}

export default App;

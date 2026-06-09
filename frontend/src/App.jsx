import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Activity, ShieldAlert, FileText, UploadCloud, LayoutDashboard } from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import UploadLogs from './pages/UploadLogs';
import Reports from './pages/Reports';

function App() {
  const location = useLocation();
  
  const getLinkClass = (path) => {
    return `flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
      location.pathname === path ? 'bg-primary text-white shadow-md' : 'hover:bg-slate-800 text-slate-300'
    }`;
  };

  return (
    <div className="flex h-screen bg-background text-slate-200 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-surface flex flex-col shadow-2xl border-r border-slate-800 z-10">
        <div className="p-6 flex items-center space-x-3 border-b border-slate-800">
          <ShieldAlert className="text-primary w-8 h-8" />
          <span className="text-xl font-bold tracking-wide text-white">ThreatAI</span>
        </div>
        <nav className="flex-1 p-4 space-y-2 mt-4">
          <Link to="/" className={getLinkClass('/')}>
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </Link>
          <Link to="/analytics" className={getLinkClass('/analytics')}>
            <Activity className="w-5 h-5" />
            <span className="font-medium">Analytics</span>
          </Link>
          <Link to="/reports" className={getLinkClass('/reports')}>
            <FileText className="w-5 h-5" />
            <span className="font-medium">Reports</span>
          </Link>
          <Link to="/upload" className={getLinkClass('/upload')}>
            <UploadCloud className="w-5 h-5" />
            <span className="font-medium">Upload Logs</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-background p-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/upload" element={<UploadLogs />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

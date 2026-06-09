import React, { useEffect, useState } from 'react';
import { ShieldAlert, Activity, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../services/api';

const Dashboard = () => {
  const [metrics, setMetrics] = useState({ total_logs: 0, threats_detected: 0, critical_alerts: 0, risk_score: 0 });
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [metricsRes, trendRes] = await Promise.all([
          api.get('/analytics/metrics'),
          api.get('/analytics/trend')
        ]);
        setMetrics(metricsRes.data);
        setTrendData(trendRes.data);
      } catch (error) {
        console.error("Error fetching dashboard data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) return <div className="text-slate-400 flex items-center justify-center h-full">Loading Dashboard...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-8">System Overview</h1>
      
      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg flex items-center space-x-4 hover:border-slate-500 transition">
          <div className="p-3 bg-blue-500/20 rounded-lg"><Activity className="w-8 h-8 text-blue-500" /></div>
          <div>
            <p className="text-slate-400 text-sm font-medium">Total Logs</p>
            <p className="text-3xl font-bold text-white">{metrics.total_logs}</p>
          </div>
        </div>
        <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg flex items-center space-x-4 hover:border-slate-500 transition">
          <div className="p-3 bg-red-500/20 rounded-lg"><ShieldAlert className="w-8 h-8 text-red-500" /></div>
          <div>
            <p className="text-slate-400 text-sm font-medium">Threats Detected</p>
            <p className="text-3xl font-bold text-white">{metrics.threats_detected}</p>
          </div>
        </div>
        <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg flex items-center space-x-4 hover:border-slate-500 transition">
          <div className="p-3 bg-yellow-500/20 rounded-lg"><AlertTriangle className="w-8 h-8 text-yellow-500" /></div>
          <div>
            <p className="text-slate-400 text-sm font-medium">Critical Alerts</p>
            <p className="text-3xl font-bold text-white">{metrics.critical_alerts}</p>
          </div>
        </div>
        <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg flex items-center space-x-4 hover:border-slate-500 transition">
          <div className="p-3 bg-emerald-500/20 rounded-lg"><ShieldAlert className="w-8 h-8 text-emerald-500" /></div>
          <div>
            <p className="text-slate-400 text-sm font-medium">Risk Score</p>
            <p className="text-3xl font-bold text-white">{metrics.risk_score} / 100</p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-surface p-6 rounded-xl border border-slate-700 shadow-lg mt-8">
        <h2 className="text-xl font-bold text-white mb-6">Anomaly Trend Analysis</h2>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAnomalies" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
              />
              <Area type="monotone" dataKey="anomalies" stroke="#ef4444" fillOpacity={1} fill="url(#colorAnomalies)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

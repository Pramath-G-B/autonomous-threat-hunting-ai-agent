import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../services/api';

const Analytics = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/logs/?limit=200');
      setLogs(res.data);
    } catch (error) {
      console.error("Error fetching logs", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    if (filter === 'ANOMALIES') return log.is_anomaly;
    if (filter === 'CRITICAL') return log.severity === 'CRITICAL';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-white">Security Analytics</h1>
        <div className="flex space-x-2 bg-surface p-1 rounded-lg border border-slate-700">
          {['ALL', 'ANOMALIES', 'CRITICAL'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition ${filter === f ? 'bg-primary text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface rounded-xl border border-slate-700 shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase bg-slate-800/80 border-b border-slate-700">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Source</th>
                <th className="px-6 py-4">Severity</th>
                <th className="px-6 py-4">Event Type</th>
                <th className="px-6 py-4">Message</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Loading data...</td></tr>
              ) : filteredLogs.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">No logs found.</td></tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-4 text-slate-300 font-mono text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="px-6 py-4">{log.source}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${log.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                          log.severity === 'WARNING' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                            'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        }`}>
                        {log.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{log.event_type}</td>
                    <td className="px-6 py-4 text-slate-400 truncate max-w-xs" title={log.message}>{log.message}</td>
                    <td className="px-6 py-4">
                      {log.is_anomaly ? (
                        <span className="text-red-400 font-bold bg-red-500/10 px-2 py-1 rounded flex items-center w-max"><AlertTriangle className="w-3 h-3 mr-1" /> Anomaly</span>
                      ) : (
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded w-max inline-block">Normal</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Analytics;

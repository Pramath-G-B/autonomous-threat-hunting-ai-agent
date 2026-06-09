import React, { useEffect, useState } from 'react';
import { FileText, Download, ShieldAlert, Cpu } from 'lucide-react';
import api from '../services/api';

const cleanSummaryText = (text) => {
  if (!text) return "No summary available.";
  if (typeof text !== 'string') return String(text);
  
  let cleaned = text;
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === 'string') {
      cleaned = parsed;
    }
  } catch (e) {
    // Ignore JSON parse error
  }
  
  return cleaned.replace(/\\n/g, '\n').replace(/^"|"$/g, '').trim();
};

const parseTextToArray = (text) => {
  if (!text) return [];
  if (Array.isArray(text)) return text;

  let cleanText = text;
  if (typeof cleanText === 'string') {
    cleanText = cleanText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  }

  try {
    const parsed = JSON.parse(cleanText);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    // Not valid JSON
  }

  if (typeof text !== 'string') return [String(text)];

  const lines = text.split(/\\n|\n/)
    .map(line => {
      let cleaned = line.replace(/^[-\*\•\d]+\.?\s*/, '').trim();
      cleaned = cleaned.replace(/^["']|["'],?$/g, '').trim();
      return cleaned;
    })
    .filter(line => line.length > 0 && line !== '[' && line !== ']');

  return lines.length > 0 ? lines : [text];
};

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports/');
      setReports(res.data);
    } catch (error) {
      console.error("Error fetching reports", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      await api.post('/reports/generate');
      await fetchReports();
    } catch (error) {
      alert(error.response?.data?.detail || "Failed to generate report.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Threat Intelligence Reports</h1>
          <p className="text-slate-400 mt-2">AI-generated summaries of correlated anomalous activities.</p>
        </div>
        <button 
          onClick={handleGenerateReport}
          disabled={generating}
          className="bg-primary hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium transition shadow-lg shadow-blue-500/30 flex items-center space-x-2 disabled:opacity-50"
        >
          <Cpu className="w-5 h-5" />
          <span>{generating ? 'Analyzing Threats...' : 'Generate New Report'}</span>
        </button>
      </div>

      <div className="space-y-6">
        {loading ? (
          <p className="text-slate-400 text-center py-10">Loading reports...</p>
        ) : reports.length === 0 ? (
          <div className="bg-surface border border-slate-700 rounded-xl p-10 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No reports generated yet.</p>
          </div>
        ) : (
          reports.map(report => (
            <div key={report.id} className="bg-surface rounded-xl border border-slate-700 shadow-lg p-6 hover:border-slate-500 transition">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <ShieldAlert className={`w-6 h-6 ${
                    report.risk_level === 'CRITICAL' ? 'text-red-500' :
                    report.risk_level === 'HIGH' ? 'text-orange-500' :
                    report.risk_level === 'MEDIUM' ? 'text-yellow-500' : 'text-blue-500'
                  }`} />
                  <h3 className="text-xl font-bold text-white">Threat Report - {new Date(report.created_at).toLocaleDateString()}</h3>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${
                  report.risk_level === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                  report.risk_level === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                  report.risk_level === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 
                  'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                }`}>
                  {report.risk_level} RISK
                </span>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Executive Summary</h4>
                  <p className="text-slate-300 leading-relaxed bg-slate-800/50 p-4 rounded-lg whitespace-pre-wrap">{cleanSummaryText(report.summary)}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Indicators of Compromise</h4>
                    <ul className="list-disc list-inside text-slate-300 bg-slate-800/50 p-4 rounded-lg space-y-1">
                      {parseTextToArray(report.indicators).length > 0 ? (
                        parseTextToArray(report.indicators).map((ind, i) => <li key={i}>{ind}</li>)
                      ) : (
                        <li>None identified</li>
                      )}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Recommendations</h4>
                    <ul className="list-disc list-inside text-slate-300 bg-slate-800/50 p-4 rounded-lg space-y-1">
                      {parseTextToArray(report.recommendations).length > 0 ? (
                        parseTextToArray(report.recommendations).map((rec, i) => <li key={i}>{rec}</li>)
                      ) : (
                        <li>None identified</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Reports;

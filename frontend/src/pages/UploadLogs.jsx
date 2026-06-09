import React, { useState } from 'react';
import { UploadCloud, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import api from '../services/api';

const UploadLogs = () => {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, uploading, success, error
  const [message, setMessage] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setStatus('idle');
      setMessage('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await api.post('/logs/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setStatus('success');
      setMessage(res.data.message);
      setFile(null);
    } catch (err) {
      setStatus('error');
      setMessage('Failed to upload logs. Ensure backend is running and format is correct.');
      console.error(err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 mt-10">
      <h1 className="text-3xl font-bold text-white mb-2">Upload Logs</h1>
      <p className="text-slate-400 mb-8">Upload system, network, or authentication logs (CSV format) for AI threat analysis.</p>

      <div className="bg-surface border-2 border-dashed border-slate-600 rounded-2xl p-10 flex flex-col items-center justify-center text-center transition hover:border-primary hover:bg-slate-800/50">
        <UploadCloud className="w-16 h-16 text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Drag and drop your file here</h3>
        <p className="text-sm text-slate-500 mb-6">or click to browse from your computer</p>
        
        <input 
          type="file" 
          id="file-upload" 
          className="hidden" 
          accept=".csv,.txt"
          onChange={handleFileChange}
        />
        <label 
          htmlFor="file-upload" 
          className="cursor-pointer bg-primary hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-medium transition shadow-lg shadow-blue-500/30"
        >
          Select File
        </label>
      </div>

      {file && (
        <div className="bg-slate-800 p-4 rounded-lg flex items-center justify-between border border-slate-700">
          <div className="flex items-center space-x-3 text-slate-300">
            <FileText className="w-5 h-5 text-blue-400" />
            <span>{file.name}</span>
            <span className="text-slate-500 text-sm">({(file.size / 1024).toFixed(2)} KB)</span>
          </div>
          <button 
            onClick={handleUpload}
            disabled={status === 'uploading'}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-md font-medium transition disabled:opacity-50"
          >
            {status === 'uploading' ? 'Uploading...' : 'Process Logs'}
          </button>
        </div>
      )}

      {status === 'success' && (
        <div className="bg-emerald-500/10 border border-emerald-500/50 text-emerald-400 p-4 rounded-lg flex items-start space-x-3 mt-4">
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{message}</p>
        </div>
      )}

      {status === 'error' && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg flex items-start space-x-3 mt-4">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p>{message}</p>
        </div>
      )}
    </div>
  );
};

export default UploadLogs;

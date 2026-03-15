import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';

const DiagramUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(selected);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/generate-diagram-games', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onUploadSuccess(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.error || 'Failed to analyze diagram. Please try a clearer image.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-8 bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Diagram Learning Mode</h2>
        <p className="text-blue-200">Upload a science diagram to transform it into interactive games!</p>
      </div>

      <div className="relative group">
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div className={`
          border-3 border-dashed rounded-2xl p-12 transition-all duration-300
          ${preview ? 'border-green-400/50 bg-green-400/5' : 'border-white/30 hover:border-blue-400/50 bg-white/5'}
          flex flex-col items-center justify-center
        `}>
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-64 rounded-lg shadow-lg mb-4" />
          ) : (
            <>
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <p className="text-white font-medium">Click or drag image here</p>
              <p className="text-white/50 text-sm mt-1">Water Cycle, Plant Parts, Circuits, etc.</p>
            </>
          )}
        </div>
      </div>

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-200 text-sm text-center"
        >
          {error}
        </motion.div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || loading}
        className={`
          w-full mt-8 py-4 px-8 rounded-2xl font-bold text-lg transition-all
          ${file && !loading 
            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-900/40 hover:-translate-y-1' 
            : 'bg-white/10 text-white/30 cursor-not-allowed'}
        `}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-3">
             <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
             Extracting Labels Locally...
          </div>
        ) : (
          'Generate Educational Games'
        )}
      </button>
    </div>
  );
};

export default DiagramUpload;

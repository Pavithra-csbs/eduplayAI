import React, { useState } from 'react';
import { Upload, ImageIcon, Sparkles, Gamepad2, Play, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const DiagramGenerator = () => {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1); // 1: Upload, 2: Analysis, 3: Success
    const [analysis, setAnalysis] = useState(null);
    const navigate = useNavigate();

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setPreview(URL.createObjectURL(selectedFile));
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            // 1. Upload
            const uploadRes = await fetch('http://127.0.0.1:8000/diagram/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: formData
            });
            const diagramData = await uploadRes.json();

            // 2. Initial Analysis
            const analyzeRes = await fetch(`http://127.0.0.1:8000/diagram/analyze/${diagramData.id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const analyzedData = await analyzeRes.json();
            
            setAnalysis(analyzedData);
            setStep(2); // Move to review
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateGames = async () => {
        setLoading(true);
        try {
            const genRes = await fetch(`http://127.0.0.1:8000/diagram/generate-games/${analysis.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ labels: analysis.labels })
            });
            const finalData = await genRes.json();
            setAnalysis(finalData);
            setStep(3);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const addLabel = (label) => {
        if (!label) return;
        setAnalysis(prev => ({
            ...prev,
            labels: [...(prev.labels || []), label]
        }));
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center space-y-2">
                <h2 className="text-3xl font-black font-display text-slate-800">Diagram to Game Generator</h2>
                <p className="text-slate-500">Upload a science diagram and let AI turn it into an interactive game!</p>
            </div>

            <div className="card p-8 bg-white border-2 border-dashed border-slate-200 rounded-[2rem]">
                <AnimatePresence mode="wait">
                    {step === 1 && (
                        <motion.div 
                            key="step1"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="flex flex-col items-center gap-6"
                        >
                            <div className="w-24 h-24 bg-primary-50 rounded-3xl flex items-center justify-center text-primary-500">
                                <ImageIcon size={48} />
                            </div>
                            
                            {!preview ? (
                                <label className="cursor-pointer group">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="px-6 py-3 bg-primary-500 text-white font-bold rounded-2xl hover:bg-primary-600 transition-all flex items-center gap-2 shadow-lg shadow-primary-500/20">
                                            <Upload size={20} />
                                            Choose Diagram File
                                        </div>
                                        <p className="text-xs text-slate-400 font-medium">JPG, PNG or PDF diagrams</p>
                                    </div>
                                    <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                                </label>
                            ) : (
                                <div className="space-y-6 w-full max-w-md">
                                    <div className="relative rounded-2xl overflow-hidden border-4 border-slate-50 shadow-xl">
                                        <img src={preview} alt="Diagram Preview" className="w-full h-auto" />
                                        <button 
                                            onClick={() => { setFile(null); setPreview(null); }}
                                            className="absolute top-2 right-2 p-2 bg-white/90 text-red-500 rounded-lg hover:bg-white transition-colors border border-red-100"
                                        >
                                            Change
                                        </button>
                                    </div>
                                    <button 
                                        onClick={handleUpload}
                                        disabled={loading}
                                        className="w-full py-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-black text-lg rounded-2xl shadow-xl shadow-primary-500/20 flex items-center justify-center gap-3 active:scale-95 transition-all"
                                    >
                                        {loading ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Uploading Diagram...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles size={24} />
                                                Start AI Analysis
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    )}

                    {step === 2 && analysis && (
                        <motion.div 
                            key="step2"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-8"
                        >
                            <div className="flex flex-col items-center text-center gap-4">
                                <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center">
                                    <Sparkles size={32} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-slate-800">Identify Diagram Concepts</h3>
                                    <p className="text-slate-500">I found these labels. Add any missing ones before we make the games!</p>
                                </div>
                            </div>

                            <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100 space-y-6">
                                <div className="flex flex-wrap gap-3">
                                    {analysis.labels.map((label, idx) => (
                                        <div key={idx} className="group relative">
                                            <span className="px-4 py-2 bg-white text-slate-700 font-bold rounded-xl border border-slate-200 shadow-sm flex items-center gap-2 group-hover:border-red-200 transition-colors">
                                                {label}
                                                <button 
                                                    onClick={() => setAnalysis(prev => ({ ...prev, labels: prev.labels.filter((_, i) => i !== idx) }))}
                                                    className="text-slate-300 hover:text-red-500 transition-colors"
                                                    title="Remove Label"
                                                >
                                                    <XCircle size={14} />
                                                </button>
                                            </span>
                                        </div>
                                    ))}
                                    
                                    <div className="flex-1 min-w-[200px] relative">
                                        <input 
                                            type="text" 
                                            placeholder="Type a missing label + Enter" 
                                            className="w-full px-4 py-2 bg-white border-2 border-dashed border-primary-200 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-500 focus:bg-white focus:border-solid transition-all placeholder:text-slate-300"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    addLabel(e.target.value);
                                                    e.target.value = '';
                                                }
                                            }}
                                        />
                                        <div className="absolute -top-6 left-0 text-[10px] font-black uppercase text-primary-400 tracking-widest">
                                            Manual Add Mode
                                        </div>
                                    </div>
                                </div>

                                {analysis.labels.length === 1 && (
                                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 flex items-center gap-3 text-amber-700">
                                        <AlertCircle size={18} className="shrink-0" />
                                        <p className="text-xs font-bold leading-tight">
                                            I only found 1 label! Type in the names of other parts you see in the diagram (like Cotton Plug or Funnel) for a better game experience.
                                        </p>
                                    </div>
                                )}

                                <div className="pt-4 border-t border-secondary-100">
                                    <button 
                                        onClick={handleGenerateGames}
                                        disabled={loading || analysis.labels.length < 1}
                                        className="w-full py-4 bg-primary-500 text-white font-black text-lg rounded-2xl shadow-xl shadow-primary-500/20 flex items-center justify-center gap-3 active:scale-95 transition-all hover:bg-primary-600 disabled:opacity-50 disabled:grayscale disabled:scale-100"
                                    >
                                        {loading ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Creating Your Games...
                                            </>
                                        ) : (
                                            <>
                                                <Gamepad2 size={24} />
                                                Generate 3 Interactive Games
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {step === 3 && analysis && (
                        <motion.div 
                            key="step3"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-8"
                        >
                            <div className="flex flex-col items-center text-center gap-4">
                                <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center">
                                    <CheckCircle2 size={32} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-slate-800">Diagram Analyzed!</h3>
                                    <p className="text-slate-500">I've identified {analysis.labels.length} labels and created 3 custom games.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {analysis.generated_games.map((game, idx) => (
                                    <div key={idx} className="bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-4 hover:shadow-lg transition-shadow">
                                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-primary-500 shadow-sm">
                                            {game.type === 'labeling' ? <Play size={24} /> : <Gamepad2 size={24} />}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 capitalize">{game.type.replace('_', ' ')} Game</h4>
                                            <p className="text-xs text-slate-400 font-medium">Practice identifying concepts</p>
                                        </div>
                                        <button 
                                            onClick={() => navigate(`/app/game/diag_${analysis.id}_${idx}`)}
                                            className="w-full py-2 bg-white text-primary-600 font-bold text-sm rounded-xl border border-primary-100 hover:bg-primary-50 transition-colors"
                                        >
                                            Play Now
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="p-6 bg-slate-900 rounded-3xl text-white">
                                <h4 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                                    <Sparkles size={16} /> Concepts Found
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {analysis.labels.map((label, lidx) => (
                                        <span key={lidx} className="px-3 py-1 bg-white/10 rounded-full text-xs font-bold">
                                            {label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default DiagramGenerator;

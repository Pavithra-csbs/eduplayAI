import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

const LabelingGame = ({ data, onComplete }) => {
    // Helper to get questions with resilient key mapping
    const getNormalizedQuestions = (rawQuestions) => {
        if (!rawQuestions) return [];
        return rawQuestions.map(q => ({
            label: q.label || q.concept || q.title || q.text || "Unknown",
            description: q.description || q.definition || q.function || q.meaning || "No description provided."
        }));
    };

    const questions = getNormalizedQuestions(data?.questions);

    const [items, setItems] = useState(() => {
        return [...questions].sort(() => Math.random() - 0.5);
    });
    const [answers, setAnswers] = useState({});
    const [showResults, setShowResults] = useState(false);

    if (questions.length < 2) {
        return (
            <div className="card p-12 text-center bg-white border-2 border-slate-100 rounded-3xl space-y-6">
                <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                    <AlertCircle size={40} />
                </div>
                <div className="space-y-2">
                    <h3 className="text-2xl font-black text-slate-800">Incomplete Labels</h3>
                    <p className="text-slate-500 font-medium">I couldn't find enough distinct parts in this diagram to create a labeling game.</p>
                </div>
                <button 
                    onClick={() => onComplete(0)} 
                    className="px-8 py-3 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all active:scale-95"
                >
                    Try Another Game
                </button>
            </div>
        );
    }

    const handleSubmit = () => {
        let correctCount = 0;
        questions.forEach((q, idx) => {
            if (answers[idx] === q.label) correctCount++;
        });
        const score = Math.round((correctCount / questions.length) * 100);
        setShowResults(true);
        setTimeout(() => onComplete(score), 2500);
    };

    return (
        <div className="card p-8 space-y-8 bg-white border-none shadow-2xl rounded-[2.5rem]">
            <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary-50 text-primary-600 rounded-full text-xs font-black uppercase tracking-widest mb-2">
                    Visual Learning
                </div>
                <h3 className="text-3xl font-black text-slate-800">Diagram Detective</h3>
                <p className="text-slate-500 font-bold">Match the descriptions to the correct diagram labels!</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    {questions.map((q, idx) => (
                        <div key={idx} className="space-y-2 group">
                            <div className="flex items-center gap-2">
                                <span className="w-6 h-6 bg-slate-100 text-slate-400 rounded-lg flex items-center justify-center text-xs font-black group-hover:bg-primary-100 group-hover:text-primary-500 transition-colors">
                                    {idx + 1}
                                </span>
                                <p className="text-sm font-bold text-slate-600 leading-tight">
                                    {q.description}
                                </p>
                            </div>
                            <select 
                                onChange={(e) => setAnswers(prev => ({ ...prev, [idx]: e.target.value }))}
                                className={`w-full p-4 bg-slate-50 border-2 rounded-2xl focus:outline-none transition-all font-bold appearance-none cursor-pointer
                                    ${showResults 
                                        ? (answers[idx] === q.label 
                                            ? "border-green-500 bg-green-50 text-green-700" 
                                            : "border-red-500 bg-red-50 text-red-700")
                                        : "border-slate-100 focus:border-primary-500 hover:border-primary-200"
                                    }
                                `}
                                disabled={showResults}
                                value={answers[idx] || ""}
                            >
                                <option value="">Select the correct part...</option>
                                {items.map((item, i) => (
                                    <option key={i} value={item.label}>{item.label}</option>
                                ))}
                            </select>
                        </div>
                    ))}
                </div>

                <div className="relative">
                     <div className="sticky top-0 p-8 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-[2rem] border-4 border-dashed border-white shadow-inner flex flex-col items-center">
                        <p className="text-primary-600 font-black uppercase tracking-widest text-xs mb-6">Parts Identified</p>
                        <div className="flex flex-wrap gap-3 justify-center">
                            {items.map((item, i) => (
                                <motion.span 
                                    key={i} 
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="px-5 py-3 bg-white text-slate-700 font-black rounded-2xl shadow-sm border-2 border-primary-100/50 hover:border-primary-500 transition-colors"
                                >
                                    {item.label}
                                </motion.span>
                            ))}
                        </div>
                        
                        <div className="mt-10 p-4 bg-white/50 rounded-2xl text-center">
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Pro Tip</p>
                            <p className="text-xs text-slate-500 font-medium italic">Read the descriptions carefully to find the match!</p>
                        </div>
                    </div>
                </div>
            </div>

            <button 
                onClick={handleSubmit} 
                disabled={showResults || Object.keys(answers).length < questions.length}
                className="w-full py-5 bg-gradient-to-r from-primary-600 to-primary-500 text-white font-black text-xl rounded-[1.5rem] shadow-xl shadow-primary-500/30 hover:shadow-primary-500/40 hover:-translate-y-1 disabled:opacity-50 disabled:translate-y-0 transition-all active:scale-95 mt-4"
            >
                {showResults ? 'Checking Accuracy...' : 'Complete Labeling'}
            </button>
        </div>
    );
};

export default LabelingGame;

import React, { useState } from 'react';
import { motion, Reorder } from 'framer-motion';
import { GripVertical, AlertCircle, Sparkles } from 'lucide-react';

const PuzzleGame = ({ data, onComplete }) => {
    // Helper to get questions with resilient key mapping
    const getNormalizedQuestions = (rawQuestions) => {
        if (!rawQuestions) return [];
        return rawQuestions.map(q => ({
            label: q.label || q.concept || q.title || q.text || q.step || "Unknown",
            description: q.description || q.definition || q.function || q.meaning || q.action || "No details provided."
        }));
    };

    const questions = getNormalizedQuestions(data?.questions);

    const [items, setItems] = useState(() => {
        return [...questions].sort(() => Math.random() - 0.5);
    });
    const [isChecking, setIsChecking] = useState(false);

    if (questions.length < 2) {
        return (
            <div className="card p-12 text-center bg-white border-2 border-slate-100 rounded-3xl space-y-6">
                <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                    <AlertCircle size={40} />
                </div>
                <div className="space-y-2">
                    <h3 className="text-2xl font-black text-slate-800">Puzzle Too Simple</h3>
                    <p className="text-slate-500 font-medium">I couldn't find enough steps in this diagram to create a sequencing puzzle.</p>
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

    const handleCheck = () => {
        setIsChecking(true);
        let correctCount = 0;
        items.forEach((item, idx) => {
            if (item.label === questions[idx].label) correctCount++;
        });
        
        const score = Math.round((correctCount / questions.length) * 100);
        setTimeout(() => onComplete(score), 2500);
    };

    return (
        <div className="card p-8 space-y-8 bg-white border-none shadow-2xl rounded-[2.5rem]">
            <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-secondary-50 text-secondary-600 rounded-full text-xs font-black uppercase tracking-widest mb-2">
                    Logical Flow
                </div>
                <h3 className="text-3xl font-black text-slate-800">Process Puzzler</h3>
                <p className="text-slate-500 font-bold">Unscramble the steps into their correct logical sequence!</p>
            </div>

            <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-4">
                {items.map((item, idx) => (
                    <Reorder.Item 
                        key={item.label} 
                        value={item}
                        className="p-5 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] flex items-center gap-5 cursor-grab active:cursor-grabbing hover:border-secondary-300 transition-all group shadow-sm active:shadow-lg active:scale-[1.02]"
                    >
                        <div className="p-2 bg-white rounded-xl text-slate-400 group-hover:text-secondary-500 transition-colors shadow-sm border border-slate-100">
                             <GripVertical size={20} />
                        </div>
                        
                        <div className="flex-1 space-y-0.5">
                            <span className="font-black text-slate-700 text-lg leading-tight">{item.label}</span>
                            <p className="text-xs text-slate-400 font-bold italic line-clamp-1">{item.description}</p>
                        </div>

                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border-2 border-slate-50 shadow-inner">
                            <span className="text-xs font-black text-slate-300 italic">?</span>
                        </div>
                    </Reorder.Item>
                ))}
            </Reorder.Group>

            <div className="flex items-center gap-3 p-4 bg-secondary-50 rounded-2xl border-2 border-secondary-100">
                <div className="p-2 bg-white rounded-xl text-secondary-500 shadow-sm">
                    <Sparkles size={18} />
                </div>
                <p className="text-xs text-secondary-700 font-bold">AI Tip: The first step is usually where the process begins or enters!</p>
            </div>

            <button 
                onClick={handleCheck}
                disabled={isChecking}
                className="w-full py-5 bg-gradient-to-r from-secondary-600 to-secondary-500 text-white font-black text-xl rounded-[1.5rem] shadow-xl shadow-secondary-500/30 hover:shadow-secondary-500/40 hover:-translate-y-1 disabled:opacity-50 disabled:translate-y-0 transition-all active:scale-95"
            >
                {isChecking ? 'Analyzing Your Logic...' : 'Verify Sequence'}
            </button>
        </div>
    );
};

export default PuzzleGame;

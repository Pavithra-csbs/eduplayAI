import React, { useState, useEffect } from 'react';
import { contentApi } from '../api';
import { useAuth } from '../context/AuthContext';
import {
    BrainCircuit,
    Sparkles,
    CheckCircle2,
    Target,
    Zap,
    TrendingUp,
    Star
} from 'lucide-react';
import { motion } from 'framer-motion';

const Profile = () => {
    const { user } = useAuth();
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        contentApi.getLearningTwinProfile()
            .then(res => setProfileData(res.data))
            .catch(err => {
                console.error("Failed to fetch Learning Twin:", err);
                setError("AI System is currently synchronizing your profile. Try again soon!");
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="flex flex-col items-center justify-center h-full space-y-4">
            <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
            <p className="text-slate-500 font-bold animate-pulse text-xl font-display">Syncing with your AI Twin...</p>
        </div>
    );

    if (error) return (
        <div className="flex flex-col items-center justify-center h-full space-y-4 max-w-md mx-auto text-center">
            <div className="w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                <Target size={40} />
            </div>
            <h2 className="text-2xl font-bold font-display text-slate-800">Connection Interrupted</h2>
            <p className="text-slate-500">{error}</p>
        </div>
    );

    const { student_profile, recommendations } = profileData;

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-12">
                <div className="space-y-4 text-center md:text-left flex-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-xs font-bold uppercase tracking-wider">
                        <BrainCircuit size={14} />
                        Cognitive Analytics
                    </div>
                    <h1 className="text-4xl md:text-5xl font-display font-black text-slate-800 leading-tight">
                        Your AI <span className="text-primary-600">Learning Twin</span>
                    </h1>
                    <p className="text-slate-500 font-medium text-lg max-w-xl">
                        A real-time reflection of your brain's unique learning patterns, identifying what you excel at and what games you should play next to level up.
                    </p>
                </div>

                <div className="w-32 h-32 md:w-48 md:h-48 bg-gradient-to-br from-primary-400 to-secondary-500 rounded-full shadow-2xl flex items-center justify-center text-white relative">
                    <div className="absolute inset-0 border-4 border-white/30 rounded-full animate-pulse"></div>
                    <BrainCircuit size={80} strokeWidth={1.5} />
                </div>
            </div>

            {/* Top Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths Card */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-green-50 border-2 border-green-200 rounded-[2rem] p-8 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow"
                >
                    <div className="absolute top-0 right-0 p-6 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform">
                        <Star size={120} />
                    </div>
                    <div className="flex items-center gap-3 mb-6 relative z-10">
                        <div className="w-12 h-12 bg-green-200 text-green-700 rounded-2xl flex items-center justify-center">
                            <TrendingUp size={24} />
                        </div>
                        <h3 className="text-2xl font-bold font-display text-green-800">Mastered Skills</h3>
                    </div>
                    <div className="flex flex-wrap gap-2 relative z-10">
                        {student_profile.strong_topics.length > 0 ? (
                            student_profile.strong_topics.map((topic, i) => (
                                <span key={i} className="px-4 py-2 bg-white text-green-700 font-bold rounded-xl shadow-sm text-sm border border-green-100 flex items-center gap-2">
                                    <CheckCircle2 size={16} className="text-green-500" />
                                    {topic}
                                </span>
                            ))
                        ) : (
                            <span className="text-green-600 font-medium">Keep playing to build your strengths!</span>
                        )}
                    </div>
                </motion.div>

                {/* Weaknesses Card */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                    className="bg-orange-50 border-2 border-orange-200 rounded-[2rem] p-8 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow"
                >
                    <div className="absolute top-0 right-0 p-6 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform">
                        <Target size={120} />
                    </div>
                    <div className="flex items-center gap-3 mb-6 relative z-10">
                        <div className="w-12 h-12 bg-orange-200 text-orange-700 rounded-2xl flex items-center justify-center">
                            <Target size={24} />
                        </div>
                        <h3 className="text-2xl font-bold font-display text-orange-800">Focus Areas</h3>
                    </div>
                    <div className="flex flex-wrap gap-2 relative z-10">
                        {student_profile.weak_topics.length > 0 ? (
                            student_profile.weak_topics.map((topic, i) => (
                                <span key={i} className="px-4 py-2 bg-white text-orange-700 font-bold rounded-xl shadow-sm text-sm border border-orange-100 flex items-center gap-2">
                                    <Zap size={16} className="text-orange-500" />
                                    {topic}
                                </span>
                            ))
                        ) : (
                            <span className="text-orange-600 font-medium">You're doing great across the board!</span>
                        )}
                    </div>
                </motion.div>
            </div>

            {/* Cognitive Profile Row */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="card p-8 bg-slate-800 text-white shadow-xl relative overflow-hidden"
            >
                <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
                
                <h3 className="text-2xl font-bold font-display mb-8 text-center relative z-10">Your Unique Mental Blueprint</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
                    <div className="bg-slate-700/50 rounded-3xl p-6 border border-slate-600 backdrop-blur-sm">
                        <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-2">Dominant Learning Style</p>
                        <p className="text-3xl font-black text-secondary-300">{student_profile.learning_style}</p>
                        <p className="text-slate-300 mt-2 text-sm leading-relaxed">
                            Based on your high scores in specific interactive game types, your brain prefers this method of absorbing data.
                        </p>
                    </div>
                    <div className="bg-slate-700/50 rounded-3xl p-6 border border-slate-600 backdrop-blur-sm">
                        <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-2">Cognitive Velocity</p>
                        <p className="text-3xl font-black text-primary-300">{student_profile.learning_speed}</p>
                        <p className="text-slate-300 mt-2 text-sm leading-relaxed">
                            How quickly you process and master new concepts before requiring advanced challenges.
                        </p>
                    </div>
                </div>
            </motion.div>

            {/* Recommendations Row */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-6"
            >
                <h3 className="text-2xl font-bold font-display text-slate-800 flex items-center gap-3">
                    <Sparkles className="text-primary-500" />
                    AI Recommendations for You
                </h3>
                
                <div className="space-y-4">
                    {recommendations.map((rec, i) => (
                        <div key={i} className="bg-white border-2 border-slate-100 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-primary-200 hover:shadow-md transition-all">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-primary-50 text-primary-600 rounded-full flex items-center justify-center font-bold pb-0.5 shrink-0 border border-primary-100">
                                    {i + 1}
                                </div>
                                <p className="text-slate-700 font-medium text-lg">{rec}</p>
                            </div>
                            <button className="px-6 py-2 bg-slate-50 hover:bg-primary-50 hover:text-primary-600 text-slate-500 font-bold rounded-xl transition-colors shrink-0 whitespace-nowrap">
                                Try Action
                            </button>
                        </div>
                    ))}
                </div>
            </motion.div>

        </div>
    );
};

export default Profile;

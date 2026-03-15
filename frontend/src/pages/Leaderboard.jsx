import React, { useState, useEffect } from 'react';
import { contentApi } from '../api';
import { Trophy, Medal, Crown, User, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

const Leaderboard = () => {
    const [scores, setScores] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        contentApi.getLeaderboard()
            .then(res => setScores(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="text-center p-12 text-slate-500 font-bold">Loading Champions...</div>;

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-4">
                <h1 className="text-5xl font-display font-black text-slate-800">Hall of Fame</h1>
                <p className="text-slate-500 font-medium text-lg">See who's leading the learning adventure!</p>
            </div>

            <div className="grid grid-cols-3 gap-6 items-end py-12">
                {/* Podium - 2nd place */}
                <div className="flex flex-col items-center gap-4">
                    <div className="w-20 h-20 rounded-full border-4 border-slate-200 bg-white shadow-lg flex items-center justify-center overflow-hidden">
                        <img src="https://i.pravatar.cc/100?u=2" alt="2nd" />
                    </div>
                    <div className="w-full bg-slate-100 h-24 rounded-t-3xl flex flex-col items-center justify-center p-4">
                        <Medal className="text-slate-400 mb-1" />
                        <p className="font-black text-slate-700">{scores[1]?.score || 0}</p>
                        <p className="text-xs font-bold text-slate-500 truncate">{scores[1]?.name || 'N/A'}</p>
                    </div>
                </div>

                {/* Podium - 1st place */}
                <div className="flex flex-col items-center gap-4">
                    <motion.div
                        animate={{ y: [0, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 2.5 }}
                        className="w-28 h-28 rounded-full border-8 border-accent-400 bg-white shadow-2xl flex items-center justify-center overflow-hidden z-10 scale-110"
                    >
                        <img src="https://i.pravatar.cc/120?u=1" alt="1st" />
                    </motion.div>
                    <div className="w-full bg-gradient-to-b from-accent-400 to-accent-600 h-40 rounded-t-3xl flex flex-col items-center justify-center p-4 text-white shadow-xl relative">
                        <Crown className="absolute -top-6 text-accent-400 fill-accent-400" size={40} />
                        <Trophy className="mb-1" size={32} />
                        <p className="text-3xl font-black">{scores[0]?.score || 0}</p>
                        <p className="text-sm font-black truncate">{scores[0]?.name || 'Champion'}</p>
                    </div>
                </div>

                {/* Podium - 3rd place */}
                <div className="flex flex-col items-center gap-4">
                    <div className="w-20 h-20 rounded-full border-4 border-orange-200 bg-white shadow-lg flex items-center justify-center overflow-hidden">
                        <img src="https://i.pravatar.cc/100?u=3" alt="3rd" />
                    </div>
                    <div className="w-full bg-orange-100 h-16 rounded-t-3xl flex flex-col items-center justify-center p-4">
                        <Medal className="text-orange-400 mb-1" />
                        <p className="font-black text-orange-700">{scores[2]?.score || 0}</p>
                        <p className="text-xs font-bold text-orange-500 truncate">{scores[2]?.name || 'N/A'}</p>
                    </div>
                </div>
            </div>

            <div className="card p-4 space-y-1">
                {scores.slice(3).map((item, idx) => (
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group"
                    >
                        <div className="flex items-center gap-4">
                            <span className="w-8 text-lg font-black text-slate-300 group-hover:text-primary-400">{idx + 4}</span>
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 overflow-hidden">
                                <User size={20} />
                            </div>
                            <span className="font-bold text-slate-700">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-1 text-green-500 font-bold text-xs">
                                <TrendingUp size={14} />
                                <span>+12 XP</span>
                            </div>
                            <span className="text-lg font-black text-slate-800">{item.score} pts</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default Leaderboard;

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contentApi } from '../api';
import { useAuth } from '../context/AuthContext';
import {
    Swords,
    Trophy,
    Timer,
    Zap,
    Users,
    CheckCircle2,
    XCircle,
    Loader2,
    Sparkles,
    ChevronLeft,
    TrendingUp,
    Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Battle = () => {
    const { topicId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    
    const [status, setStatus] = useState('matchmaking'); // matchmaking, active, summary, error
    const [battleId, setBattleId] = useState(null);
    const [opponent, setOpponent] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [score, setScore] = useState(0);
    const [opponentScore, setOpponentScore] = useState(0);
    const [summary, setSummary] = useState(null);
    const [matchedTime, setMatchedTime] = useState(null);
    
    const socket = useRef(null);

    // Initial Matching
    useEffect(() => {
        let matchingInterval = setInterval(() => {
            contentApi.matchBattle(topicId)
                .then(res => {
                    if (res.data.status === 'matched') {
                        clearInterval(matchingInterval);
                        setBattleId(res.data.battle_id);
                        setOpponent({ id: res.data.opponent_id, name: 'Rival Student' });
                        setMatchedTime(Date.now());
                    }
                })
                .catch(err => {
                    console.error("Matchmaking error:", err);
                    setStatus('error');
                    clearInterval(matchingInterval);
                });
        }, 3000);

        return () => clearInterval(matchingInterval);
    }, [topicId]);

    // WebSocket Logic
    useEffect(() => {
        if (!battleId) return;

        const token = localStorage.getItem('token');
        const wsUrl = `ws://${window.location.host.split(':')[0]}:8000/ws/battle/${battleId}?token=${token}`;
        socket.current = new WebSocket(wsUrl);

        socket.current.onmessage = (event) => {
            const data = JSON.parse(event.data);
            
            if (data.type === 'battle_start') {
                setQuestions(data.questions);
                setStatus('active');
            } else if (data.type === 'opponent_progress') {
                if (data.user_id !== user.id) {
                    setOpponentScore(data.score);
                }
            } else if (data.type === 'battle_summary') {
                setSummary(data);
                setStatus('summary');
            }
        };

        socket.current.onclose = () => {
            if (status === 'active') setStatus('error');
        };

        return () => socket.current?.close();
    }, [battleId]);

    const handleAnswer = (option) => {
        const isCorrect = option === questions[currentIdx].answer;
        const newScore = isCorrect ? score + 10 : score;
        setScore(newScore);

        // Sync score
        socket.current?.send(JSON.stringify({
            type: 'score_update',
            score: newScore
        }));

        if (currentIdx + 1 < questions.length) {
            setCurrentIdx(currentIdx + 1);
        } else {
            // Finished
            socket.current?.send(JSON.stringify({
                type: 'battle_finish',
                score: newScore
            }));
        }
    };

    if (status === 'matchmaking') return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
            <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className="w-32 h-32 bg-primary-500 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl shadow-primary-200"
            >
                <Swords size={64} />
            </motion.div>
            
            <div className="text-center space-y-2">
                <h2 className="text-4xl font-display font-black text-slate-800">Finding Opponent...</h2>
                <p className="text-slate-500 font-bold text-lg">AI is searching for a worthy rival for you!</p>
            </div>

            <div className="flex gap-4">
                {[1, 2, 3].map(i => (
                    <motion.div
                        key={i}
                        animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                        className="w-4 h-4 bg-primary-400 rounded-full"
                    />
                ))}
            </div>

            <button 
                onClick={() => navigate(-1)}
                className="text-slate-400 font-bold hover:text-slate-600 transition-colors pt-12"
            >
                Cancel Search
            </button>
        </div>
    );

    if (status === 'active') return (
        <div className="max-w-5xl mx-auto space-y-8">
            {/* Battle HUD */}
            <div className="grid grid-cols-2 gap-4">
                {/* My Stats */}
                <div className="card p-6 border-l-8 border-primary-500 bg-white/80 backdrop-blur-md">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary-100 text-primary-600 rounded-xl flex items-center justify-center font-black">YOU</div>
                            <span className="font-black text-slate-700">{user.name}</span>
                        </div>
                        <span className="text-3xl font-display font-black text-primary-600">{score}</span>
                    </div>
                    <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div 
                            animate={{ width: `${(currentIdx / questions.length) * 100}%` }}
                            className="h-full bg-primary-500"
                        />
                    </div>
                </div>

                {/* Opponent Stats */}
                <div className="card p-6 border-r-8 border-secondary-500 bg-white/80 backdrop-blur-md">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-3xl font-display font-black text-secondary-600">{opponentScore}</span>
                        <div className="flex items-center gap-3">
                            <span className="font-black text-slate-700">Rival</span>
                            <div className="w-10 h-10 bg-secondary-100 text-secondary-600 rounded-xl flex items-center justify-center font-black">VS</div>
                        </div>
                    </div>
                    <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div 
                            animate={{ width: `${(opponentScore/100) * 100}%` }} // Simplified estimate
                            className="h-full bg-secondary-500 ml-auto"
                        />
                    </div>
                </div>
            </div>

            {/* Question Area */}
            <AnimatePresence mode="wait">
                <motion.div 
                    key={currentIdx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="card p-12 shadow-2xl space-y-10 relative overflow-hidden"
                >
                    <div className="absolute top-0 left-0 bg-primary-500 text-white px-6 py-2 rounded-br-2xl font-black">
                        Q{currentIdx + 1} / {questions.length}
                    </div>

                    <h3 className="text-3xl font-black text-slate-800 leading-tight pt-4">
                        {questions[currentIdx].question}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {questions[currentIdx].options.map((opt, i) => (
                            <button
                                key={i}
                                onClick={() => handleAnswer(opt)}
                                className="p-6 bg-slate-50 border-2 border-slate-100 hover:border-primary-500 hover:bg-primary-50 rounded-3xl transition-all text-left font-bold text-xl text-slate-700 hover:text-primary-700 flex items-center gap-4 group"
                            >
                                <div className="w-10 h-10 bg-white rounded-xl border-2 border-slate-200 flex items-center justify-center text-slate-400 group-hover:border-primary-300 group-hover:text-primary-500 transition-colors">
                                    {String.fromCharCode(65 + i)}
                                </div>
                                {opt}
                            </button>
                        ))}
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );

    if (status === 'summary') {
        const isWinner = summary.winner_id === user.id;
        const myStats = summary.winner_id === user.id ? summary.p1_stats : summary.p2_stats;
        
        return (
            <div className="max-w-4xl mx-auto space-y-8">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className={`card p-0 overflow-hidden border-0 shadow-2xl bg-gradient-to-br ${isWinner ? 'from-yellow-400 to-orange-500' : 'from-slate-600 to-slate-800'}`}
                >
                    <div className="p-16 text-center text-white space-y-6">
                        <motion.div 
                            initial={{ y: 20 }}
                            animate={{ y: 0 }}
                            className="inline-block p-6 bg-white/20 backdrop-blur-xl rounded-full mb-4"
                        >
                            {isWinner ? <Trophy size={80} /> : <Zap size={80} />}
                        </motion.div>
                        
                        <h2 className="text-7xl font-display font-black uppercase tracking-tighter">
                            {isWinner ? 'Victory!' : 'Good Fight!'}
                        </h2>
                        <p className="text-white/80 text-2xl font-bold">
                            {isWinner ? 'You outsmarted your rival!' : 'You fought well, keep learning!'}
                        </p>
                    </div>
                    
                    <div className="bg-white p-12">
                        <div className="grid grid-cols-3 gap-8 mb-12">
                            <div className="text-center space-y-1">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Total Score</p>
                                <p className="text-4xl font-display font-black text-slate-800">{score}</p>
                            </div>
                            <div className="text-center space-y-1">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">XP Gained</p>
                                <p className="text-4xl font-display font-black text-primary-600">+{isWinner ? myStats.xp + 50 : myStats.xp}</p>
                            </div>
                            <div className="text-center space-y-1">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Time Pacing</p>
                                <p className="text-4xl font-display font-black text-secondary-600">{myStats.time.toFixed(1)}s/q</p>
                            </div>
                        </div>

                        <button 
                            onClick={() => navigate('/app/leaderboard')}
                            className="w-full btn btn-primary py-6 text-xl"
                        >
                            View Battle Leaderboard
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    return null;
};

export default Battle;

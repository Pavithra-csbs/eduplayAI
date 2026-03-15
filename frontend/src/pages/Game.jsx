import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { contentApi } from '../api';
import {
    Trophy,
    Timer,
    CheckCircle2,
    XCircle,
    Award,
    ChevronRight,
    RefreshCcw,
    Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Game Type Components
import QuizGame from '../components/GameEngine/QuizGame';
import MemoryMatch from '../components/GameEngine/MemoryMatch';
import LabelingGame from '../components/GameEngine/LabelingGame';
import PuzzleGame from '../components/GameEngine/PuzzleGame';

const Game = () => {
    const { gameId } = useParams();
    const navigate = useNavigate();
    const [game, setGame] = useState(null);
    const [loading, setLoading] = useState(true);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [timeLeft, setTimeLeft] = useState(60);
    const [xpEarned, setXpEarned] = useState(0);
    const [apiGame, setApiGame] = useState(null);
    const [adaptiveInfo, setAdaptiveInfo] = useState(null);
    const [regenerating, setRegenerating] = useState(false);

    useEffect(() => {
        const fetchGameData = async () => {
            setLoading(true);
            try {
                // Check if it's a diagram game
                if (gameId.startsWith('diag_')) {
                    const [, diagId, idx] = gameId.split('_');
                    const res = await contentApi.getDiagramGame(diagId, idx);
                    setGame(res.data);
                    setApiGame(res.data);
                    setLoading(false);
                    return;
                }

                // 1. Get base game
                const gameRes = await contentApi.getGameById(gameId);
                const gameData = gameRes.data;
                setGame(gameData);
                setApiGame(gameData);

                // 2. Get adaptive info
                const adaptRes = await contentApi.getAdaptiveInfo(gameId);
                setAdaptiveInfo(adaptRes.data);

                // 3. If needs regeneration (100% before), trigger AI for NEW content
                if (adaptRes.data.needs_regeneration) {
                    setRegenerating(true);
                    const regenRes = await contentApi.generateAdaptiveContent(gameId);
                    // Override game data with fresh AI content
                    setGame(prev => ({
                        ...prev,
                        game_data: regenRes.data.game_data,
                        current_level: regenRes.data.level
                    }));
                }
            } catch (err) {
                console.error("Failed to load adaptive game:", err);
                // Fallback handled by initial state/null check if needed
            } finally {
                setLoading(false);
                setRegenerating(false);
            }
        };

        fetchGameData();
    }, [gameId]);

    useEffect(() => {
        if (loading || regenerating || finished) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    setFinished(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [loading, regenerating, finished]);

    const handleGameComplete = (finalScore) => {
        setScore(finalScore);
        setFinished(true);
        const xp = finalScore * 10 + (timeLeft * 2);
        setXpEarned(xp);

        // Save score to backend
        contentApi.saveScore({
            game_id: parseInt(gameId),
            score: finalScore,
            feedback: `You earned ${xp} XP!`
        }).catch(err => console.error("Failed to save score", err));
    };

    if (loading) return <div className="flex items-center justify-center h-full text-xl font-bold font-display text-primary-500 animate-pulse text-center space-y-4 flex-col">
        <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
        <span>Loading Game Engine...</span>
    </div>;

    if (regenerating) return (
        <div className="flex flex-col items-center justify-center h-full space-y-6 text-center">
            <div className="relative">
                <div className="w-24 h-24 border-8 border-secondary-100 border-t-secondary-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center text-secondary-500">
                    <Zap size={32} fill="currentColor" className="animate-pulse" />
                </div>
            </div>
            <div className="space-y-2">
                <h2 className="text-3xl font-display font-black text-slate-800">Mastery Detected!</h2>
                <p className="text-slate-500 font-bold max-w-sm">Generating a new Level {adaptiveInfo?.current_level} challenge just for you...</p>
            </div>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* HUD */}
            <div className="flex items-center justify-between bg-white px-8 py-4 rounded-3xl shadow-lg border border-slate-100">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <Timer className={timeLeft < 15 ? "text-red-500 animate-pulse" : "text-primary-500"} size={20} />
                        <span className={`text-xl font-black font-display ${timeLeft < 15 ? "text-red-500" : "text-slate-700"}`}>
                            00:{timeLeft.toString().padStart(2, '0')}
                        </span>
                    </div>
                    <div className="h-8 w-px bg-slate-200 hidden md:block"></div>
                    <div className="flex items-center gap-2">
                        <Trophy className="text-secondary-500" size={20} />
                        <span className="text-xl font-black font-display text-slate-700">{score}%</span>
                    </div>
                </div>

                <div className="text-center hidden md:block">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 justify-center">
                        {game.game_type}
                        {game.current_level && <span className="text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-md">Lvl {game.current_level}</span>}
                    </p>
                    <p className="font-bold text-slate-800">{game.topic}</p>
                </div>

                <button onClick={() => navigate('/app')} className="text-slate-400 hover:text-red-500 transition-colors">
                    <XCircle size={28} />
                </button>
            </div>

            <AnimatePresence mode="wait">
                {!finished ? (
                    <motion.div
                        key="game-playing"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        className="game-container p-0 overflow-hidden"
                    >
                        {game.game_type === 'quiz' && (
                            <QuizGame 
                                data={{
                                    questions: [
                                        ...(game?.game_data?.quiz || game?.game_data?.questions || []),
                                        ...(game?.game_data?.true_false ? game.game_data.true_false.map(tf => ({
                                            question: tf.statement || tf.question,
                                            options: ["True", "False"],
                                            answer: tf.answer === true || tf.answer === "True" ? "True" : "False"
                                        })) : []),
                                        // Simple conversion for fill_blank to quiz
                                        ...(game?.game_data?.fill_blank ? game.game_data.fill_blank.map(fb => ({
                                            question: fb.question || fb.sentence,
                                            options: [fb.answer, "Incorrect A", "Incorrect B", "Incorrect C"],
                                            answer: fb.answer
                                        })) : [])
                                    ]
                                }} 
                                onComplete={handleGameComplete} 
                            />
                        )}
                        {game.game_type === 'matching' && (
                            <MemoryMatch data={game.game_data} onComplete={handleGameComplete} />
                        )}
                        {game.game_type === 'labeling' && (
                            <LabelingGame data={game.game_data} onComplete={handleGameComplete} />
                        )}
                        {game.game_type === 'puzzle' && (
                            <PuzzleGame data={game.game_data} onComplete={handleGameComplete} />
                        )}
                        {game.game_type === 'sequence' && (
                            <div className="card p-10 text-center space-y-4">
                                <h3 className="text-2xl font-bold">Sequence Puzzle</h3>
                                <div className="space-y-2">
                                    {game.game_data.steps.map((step, i) => (
                                        <div key={i} className="p-4 bg-slate-50 border-2 border-slate-100 rounded-xl font-medium">
                                            {step}
                                        </div>
                                    ))}
                                </div>
                                <button onClick={() => handleGameComplete(100)} className="btn btn-primary w-full mt-6">I've Memorized the Sequence!</button>
                            </div>
                        )}
                        {/* Add more types here */}
                    </motion.div>
                ) : (
                    <motion.div
                        key="game-results"
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="card p-12 text-center space-y-8 bg-gradient-to-b from-white to-primary-50/30 border-2 border-primary-100"
                    >
                        <div className="relative inline-block">
                            <div className="absolute inset-0 bg-primary-200 rounded-full blur-3xl opacity-50 scale-150"></div>
                            <motion.div
                                initial={{ rotate: -10, scale: 0 }}
                                animate={{ rotate: 0, scale: 1 }}
                                className="w-32 h-32 bg-primary-500 text-white rounded-full flex items-center justify-center shadow-2xl relative z-10 mx-auto"
                            >
                                <Award size={64} />
                            </motion.div>
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-5xl font-display font-black text-slate-800">Excellent Work!</h2>
                            <p className="text-xl text-slate-500 font-medium">You've mastered {game.topic}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-6 max-w-sm mx-auto">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Score</p>
                                <p className="text-3xl font-black text-primary-500">{score}%</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">XP Gained</p>
                                <p className="text-3xl font-black text-secondary-500">+{xpEarned}</p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                            <button
                                onClick={() => window.location.reload()}
                                className="btn bg-slate-100 text-slate-700 hover:bg-slate-200 w-full sm:w-auto px-8"
                            >
                                <RefreshCcw size={20} />
                                Try Again
                            </button>
                            <button
                                onClick={() => navigate('/app')}
                                className="btn btn-primary w-full sm:w-auto px-12"
                            >
                                Next Topic
                                <ChevronRight size={20} />
                            </button>
                        </div>

                        <motion.div
                            animate={{ y: [0, -10, 0] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-accent-100 text-accent-700 rounded-full text-sm font-black"
                        >
                            <Zap size={16} fill="currentColor" />
                            NEW DAILY STREAK: 5 DAYS!
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Game;

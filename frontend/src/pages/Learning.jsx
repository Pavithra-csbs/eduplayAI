import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contentApi } from '../api';
import {
    BookOpen,
    Gamepad2,
    ChevronLeft,
    ChevronRight,
    Volume2,
    Sparkles,
    ArrowRight,
    BrainCircuit,
    Loader2,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Trophy,
    Swords
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Learning = () => {
    const { topicId } = useParams();
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [games, setGames] = useState([]);
    const [missions, setMissions] = useState([]);
    const [refreshing, setRefreshing] = useState(false);
    const [customIdea, setCustomIdea] = useState("");
    const [creatingGame, setCreatingGame] = useState(false);
    const [submittingMission, setSubmittingMission] = useState(false);
    const [selectedMissionId, setSelectedMissionId] = useState(null);
    const [verificationResult, setVerificationResult] = useState(null);
    const navigate = useNavigate();

    const loadData = () => {
        setLoading(true);
        contentApi.getLesson(topicId)
            .then(res => setLesson(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));

        contentApi.getGames(topicId)
            .then(async res => {
                const gamesList = res.data;
                const enhancedGames = await Promise.all(gamesList.map(async (game) => {
                    try {
                        const adaptRes = await contentApi.getAdaptiveInfo(game.id);
                        return { ...game, ...adaptRes.data };
                    } catch (e) {
                        return game;
                    }
                }));
                setGames(enhancedGames);
            })
            .catch(err => console.error("Failed to load games:", err));

        contentApi.getMissions(topicId)
            .then(res => setMissions(res.data))
            .catch(err => console.error("Failed to load missions:", err));
    };

    useEffect(() => {
        loadData();
        window.refreshThisLesson = loadData;
    }, [topicId]);

    const handleStartGame = (gameId) => {
        navigate(`/app/game/${gameId}`);
    };

    const handleCreateCustomGame = async () => {
        if (!customIdea.trim()) return;
        setCreatingGame(true);
        try {
            await contentApi.createCustomGame(topicId, customIdea);
            setCustomIdea("");
            loadData(); // Refresh games list
        } catch (err) {
            console.error("Failed to create custom game:", err);
            alert("AI had trouble designing that game. Try a different idea!");
        } finally {
            setCreatingGame(false);
        }
    };

    const handleMissionSubmit = async (missionId, e) => {
        const file = e.target.files[0];
        if (!file) return;

        setSubmittingMission(true);
        setSelectedMissionId(missionId);
        setVerificationResult(null);
        
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await contentApi.submitMission(missionId, formData);
            setVerificationResult(res.data);
            if (res.data.status === 'approved') {
                // Success feedback is handled by the UI display of verificationResult
            }
            loadData(); // Refresh to show completed status or points
        } catch (err) {
            console.error("Failed to submit mission:", err);
            setVerificationResult({
                status: 'error',
                feedback: "Whoops! Our AI teacher is a bit overwhelmed. Check if your photo is too large or try again in a moment!"
            });
        } finally {
            setSubmittingMission(false);
            setSelectedMissionId(null);
        }
    };

    const handleRefreshLesson = async () => {
        setRefreshing(true);
        try {
            await contentApi.refreshLesson(topicId);
            if (window.refreshThisLesson) window.refreshThisLesson();
        } catch (err) {
            console.error("Failed to refresh lesson:", err);
        } finally {
            setRefreshing(false);
        }
    };

    const speakLesson = () => {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(lesson.content.substring(0, 500)); // Speak first part
            window.speechSynthesis.speak(utterance);
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center h-full space-y-4">
            <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
            <p className="text-slate-500 font-bold animate-pulse text-xl font-display">AI is preparing your lesson...</p>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            <AnimatePresence>
                {verificationResult && (
                    <motion.div
                        initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        className={`overflow-hidden rounded-[2rem] border-2 shadow-xl ${
                            verificationResult.status === 'approved' 
                                ? 'bg-green-50 border-green-200' 
                                : verificationResult.status === 'error'
                                    ? 'bg-slate-50 border-slate-200'
                                    : 'bg-orange-50 border-orange-200'
                        }`}
                    >
                        <div className="p-8 flex flex-col md:flex-row gap-6 items-start">
                            <div className={`p-4 rounded-3xl ${
                                verificationResult.status === 'approved' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                            }`}>
                                {verificationResult.status === 'approved' ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
                            </div>
                            
                            <div className="flex-1 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className={`text-2xl font-display font-black ${
                                        verificationResult.status === 'approved' ? 'text-green-800' : 'text-orange-800'
                                    }`}>
                                        {verificationResult.status === 'approved' ? 'Mission Approved!' : 'Mission Needs a Retry'}
                                    </h3>
                                    <button 
                                        onClick={() => setVerificationResult(null)}
                                        className="text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        <XCircle size={20} />
                                    </button>
                                </div>
                                <p className="text-slate-700 font-medium text-lg leading-relaxed">
                                    {verificationResult.feedback}
                                </p>
                                
                                {verificationResult.detected && (
                                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 rounded-xl border border-white text-sm font-bold text-slate-600">
                                        <div className="w-2 h-2 rounded-full bg-primary-500 animate-pulse"></div>
                                        AI Detected: <span className="text-primary-600 uppercase tracking-wider">{verificationResult.detected}</span>
                                    </div>
                                )}

                                {verificationResult.status === 'approved' && (
                                    <div className="flex flex-wrap gap-3 pt-2">
                                        <div className="flex items-center gap-2 px-4 py-2 bg-accent-50 text-accent-700 rounded-xl text-sm font-black border border-accent-100">
                                            <Sparkles size={16} />
                                            +{verificationResult.points} Reward Points
                                        </div>
                                        <div className="flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-xl text-sm font-black border border-primary-100">
                                            <Trophy size={16} />
                                            {verificationResult.badge} Unlocked
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <button
                onClick={() => navigate('/app')}
                className="flex items-center gap-2 text-slate-500 font-bold hover:text-primary-600 transition-colors"
            >
                <ChevronLeft size={20} />
                Back to Dashboard
            </button>

            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="space-y-4 text-center md:text-left flex-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-xs font-bold uppercase tracking-wider">
                        <Sparkles size={14} />
                        AI Generated Lesson
                    </div>
                    <h1 className="text-5xl md:text-6xl font-display font-black text-slate-800 leading-tight">
                        {lesson?.topic || 'Exploring Topic'}
                    </h1>

                    <div className="flex flex-wrap gap-4">
                        <button
                            onClick={speakLesson}
                            className="flex items-center gap-2 px-6 py-3 bg-white rounded-2xl shadow-sm border border-slate-100 text-slate-600 hover:text-primary-500 transition-all hover:shadow-md active:scale-95 font-bold"
                        >
                            <Volume2 size={20} />
                            Listen to Lesson
                        </button>

                        <button
                            onClick={() => navigate(`/virtual-classroom/${topicId}`)}
                            className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-2xl shadow-lg shadow-primary-100 hover:bg-primary-700 transition-all active:scale-95 font-bold"
                        >
                            <Sparkles size={20} />
                            Enter 3D Classroom
                        </button>
                    </div>

                </div>

                <div className="w-full md:w-1/2 h-64 md:h-80 rounded-[3rem] overflow-hidden shadow-2xl border-8 border-white">
                    <img
                        src="/lesson_illustration_generic_1773247442807.png"
                        alt="Topic Illustration"
                        className="w-full h-full object-cover"
                    />
                </div>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card p-10 leading-relaxed text-lg text-slate-700 prose prose-slate max-w-none shadow-2xl relative overflow-hidden bg-white/80 backdrop-blur-sm"
            >
                <div className="absolute top-0 right-0 p-8 opacity-5">
                    <BookOpen size={200} />
                </div>

                <div className="relative z-10 whitespace-pre-wrap font-medium">
                    {lesson?.content || 'Lesson content could not be loaded.'}
                </div>

                {lesson?.content?.length < 600 && (
                    <div className="mt-10 p-8 bg-primary-50 rounded-3xl border-2 border-primary-100 flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
                        <div className="space-y-1 text-center md:text-left">
                            <p className="text-primary-900 font-black text-xl flex items-center gap-2 justify-center md:justify-start">
                                <Sparkles className="text-primary-500" />
                                Want a deeper dive?
                            </p>
                            <p className="text-primary-700 font-medium italic">This is just a summary. Get a full detailed explanation written just for you!</p>
                        </div>
                        <button
                            onClick={handleRefreshLesson}
                            disabled={refreshing}
                            className="btn btn-primary shadow-primary-200 whitespace-nowrap"
                        >
                            {refreshing ? (
                                <>
                                    <Loader2 className="animate-spin" />
                                    AI is writing...
                                </>
                            ) : (
                                <>
                                    Unlock Detailed Lesson
                                    <ArrowRight />
                                </>
                            )}
                        </button>
                    </div>
                )}
            </motion.div>
            
            {/* --- AI GAME CREATOR ZONE --- */}
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card p-0 overflow-hidden border-0 shadow-2xl relative"
            >
                <div className="bg-gradient-to-br from-indigo-600 via-primary-600 to-primary-400 p-10 text-white relative overflow-hidden">
                    {/* Background Decorative Sparkles */}
                    <div className="absolute top-0 right-0 p-12 opacity-20 rotate-12">
                        <Sparkles size={160} />
                    </div>
                    
                    <div className="relative z-10 space-y-6 max-w-2xl">
                        <div className="space-y-2">
                            <h3 className="text-3xl font-display font-black flex items-center gap-3">
                                <BrainCircuit className="text-indigo-200" />
                                Magic AI Game Creator
                            </h3>
                            <p className="text-indigo-100 font-bold text-lg leading-relaxed">
                                Want to learn {lesson?.topic} in a different way? Tell the AI what kind of game you want to play!
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1">
                                <input 
                                    type="text" 
                                    placeholder="e.g., Create a space puzzle about cells..."
                                    value={customIdea}
                                    onChange={(e) => setCustomIdea(e.target.value)}
                                    disabled={creatingGame}
                                    className="w-full bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-2xl px-6 py-4 outline-none focus:border-white/50 text-white placeholder:text-white/40 font-bold transition-all"
                                />
                                {creatingGame && (
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                        <Loader2 className="animate-spin text-white/60" size={24} />
                                    </div>
                                )}
                            </div>
                            <button 
                                onClick={handleCreateCustomGame}
                                disabled={creatingGame || !customIdea.trim()}
                                className="bg-white text-primary-600 px-8 py-4 rounded-2xl font-black shadow-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {creatingGame ? 'AI is Designing...' : 'Spark Game Sparkles'}
                                <Sparkles className={`group-hover:rotate-12 transition-transform ${creatingGame ? 'animate-pulse' : ''}`} size={20} fill="currentColor" />
                            </button>
                        </div>
                        
                        <div className="flex gap-4 text-xs font-bold text-indigo-100/60 uppercase tracking-widest pt-2">
                            <span>💡 TIP: TRY "PUZZLE", "QUIZ", OR "MYSTERY"</span>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* --- REAL WORLD MISSIONS ZONE --- */}
            {missions.length > 0 && (
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center shadow-sm">
                            <BookOpen size={24} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-display font-black text-slate-800">Real-World Explorer Missions</h3>
                            <p className="text-slate-500 font-medium text-lg">Step away from the screen and explore {lesson?.topic} in real life!</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {missions.map((mission, idx) => (
                            <motion.div
                                key={mission.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 shadow-xl hover:border-green-300 transition-all group relative overflow-hidden"
                            >
                                {/* Reward Badge Tag */}
                                <div className="absolute top-0 right-0 bg-primary-500 text-white px-6 py-2 rounded-bl-3xl font-black flex items-center gap-2 shadow-lg">
                                    <Sparkles size={16} />
                                    +{mission.reward_points} pts
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-1">
                                        <h4 className="text-2xl font-black text-slate-800">{mission.title}</h4>
                                        <p className="text-slate-500 font-bold">{mission.description}</p>
                                    </div>

                                    <div className="bg-green-50/50 p-6 rounded-3xl border border-green-100/50 space-y-4">
                                        <div className="flex items-center gap-2 text-green-700 font-black uppercase tracking-widest text-xs">
                                            <Gamepad2 size={16} />
                                            Mission Task
                                        </div>
                                        <p className="text-slate-700 font-bold leading-relaxed">
                                            {mission.activity_task}
                                        </p>
                                        
                                        {mission.step_by_step_instructions && mission.step_by_step_instructions.length > 0 && (
                                            <ul className="space-y-2">
                                                {mission.step_by_step_instructions.map((step, i) => (
                                                    <li key={i} className="flex gap-3 text-sm font-medium text-slate-600">
                                                        <span className="flex-shrink-0 w-5 h-5 bg-green-200 text-green-700 rounded-full flex items-center justify-center text-[10px] font-black">{i+1}</span>
                                                        {step}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                    
                                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Target Reward</p>
                                                <p className="text-primary-600 font-black flex items-center gap-2 text-lg">
                                                    <Volume2 size={20} />
                                                    {mission.reward_badge}
                                                </p>
                                            </div>
                                            
                                            <label className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-black cursor-pointer transition-all ${submittingMission && selectedMissionId === mission.id ? 'bg-slate-200' : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-200'}`}>
                                                <input 
                                                    type="file" 
                                                    className="hidden" 
                                                    onChange={(e) => handleMissionSubmit(mission.id, e)}
                                                    disabled={submittingMission}
                                                />
                                                {submittingMission && selectedMissionId === mission.id ? (
                                                    <><Loader2 className="animate-spin" size={18} /> Uploading...</>
                                                ) : (
                                                    <><Sparkles size={18} /> Complete Mission</>
                                                )}
                                            </label>
                                        </div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase text-center italic">
                                            * Requires: {mission.photo_upload_requirement}
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* Action Zone - Game Selection */}
            <div className="bg-gradient-to-r from-primary-500 to-secondary-500 p-1 rounded-[2.5rem] shadow-xl">
                <div className="bg-white p-10 rounded-[2.4rem] space-y-8">
                    <div className="space-y-2 text-center md:text-left">
                        <h3 className="text-2xl font-display font-black text-slate-800 flex items-center gap-2 justify-center md:justify-start">
                            <BrainCircuit className="text-secondary-500" />
                            Ready to Play?
                        </h3>
                        <p className="text-slate-500 font-medium text-lg">Choose a game to test your knowledge!</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {games.length > 0 ? games.map((game) => (
                            <button
                                key={game.id}
                                onClick={() => handleStartGame(game.id)}
                                className={`flex items-center justify-between p-6 bg-slate-50 hover:bg-primary-50 border-2 rounded-3xl transition-all group relative overflow-hidden ${game.needs_regeneration ? 'border-secondary-300' : 'border-slate-100 font-bold'}`}
                            >
                                {game.needs_regeneration && (
                                    <div className="absolute top-0 right-0 bg-secondary-500 text-white px-3 py-1 text-[10px] font-black uppercase rounded-bl-xl flex items-center gap-1">
                                        <Sparkles size={10} />
                                        Mastery Unlocked
                                    </div>
                                )}
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-2xl shadow-sm transition-transform group-hover:scale-110 ${game.needs_regeneration ? 'bg-secondary-100 text-secondary-600' : 'bg-white text-primary-500'}`}>
                                        {game.game_type === 'quiz' && <Gamepad2 size={24} />}
                                        {game.game_type === 'matching' && <Sparkles size={24} />}
                                        {game.game_type === 'sequence' && <ArrowRight size={24} />}
                                    </div>
                                    <div className="text-left">
                                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                            {game.game_type}
                                            {game.current_level && (
                                                <span className="text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md">Lvl {game.current_level}</span>
                                            )}
                                        </p>
                                        <p className="font-black text-slate-700">
                                            {game.needs_regeneration ? 'Continue Challenge' : 'Start Practice'}
                                        </p>
                                    </div>
                                </div>
                                <ChevronRight className={`transition-all ${game.needs_regeneration ? 'text-secondary-400' : 'text-slate-300'} group-hover:text-primary-500 group-hover:translate-x-1`} />
                            </button>
                        )) : (
                            <div className="col-span-full py-10 text-center space-y-4">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                                    <Gamepad2 size={32} />
                                </div>
                                <p className="text-slate-500 font-bold">No games generated for this topic yet.</p>
                                <button
                                    onClick={() => navigate('/app/admin/upload')}
                                    className="btn btn-primary btn-sm"
                                >
                                    Upload Textbook to Create Games
                                </button>
                            </div>
                        )}

                        {/* Multiplayer Battle Card */}
                        <button
                            onClick={() => navigate(`/app/battle/${topicId}`)}
                            className="flex flex-col items-center justify-center p-8 bg-gradient-to-br from-primary-600 to-indigo-700 text-white border-2 border-white/20 rounded-[2.5rem] transition-all hover:scale-[1.02] hover:shadow-2xl shadow-primary-200 group relative overflow-hidden h-full min-h-[220px]"
                        >
                            <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 text-[10px] font-black uppercase rounded-full flex items-center gap-1 animate-pulse">
                                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                LIVE
                            </div>
                            <div className="p-4 bg-white/20 rounded-3xl mb-4 group-hover:rotate-12 transition-transform">
                                <Swords size={40} />
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-black text-indigo-100 uppercase tracking-widest mb-1">Learning Battle</p>
                                <p className="text-2xl font-display font-black">Challenge a Rival</p>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Learning;

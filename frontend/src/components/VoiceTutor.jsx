import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, MessageSquare, X, Send, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { authApi, contentApi } from '../api';

const VoiceTutor = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [question, setQuestion] = useState('');
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    
    const recognitionRef = useRef(null);
    const chatEndRef = useRef(null);

    useEffect(() => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = 'en-US';

            recognitionRef.current.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setQuestion(transcript);
                handleAsk(transcript);
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
            };
            
            recognitionRef.current.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                setIsListening(false);
            };
        }
    }, []);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history]);

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
        } else {
            setQuestion('');
            recognitionRef.current?.start();
            setIsListening(true);
        }
    };

    const speak = (text) => {
        if (isMuted) return;
        
        // Stop any current speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.rate = 1.0;
        utterance.pitch = 1.1; // Slightly higher pitch for a "friendly" voice
        window.speechSynthesis.speak(utterance);
    };

    const handleAsk = async (textToAsk = question) => {
        if (!textToAsk.trim()) return;
        
        setLoading(true);
        try {
            const res = await fetch('http://127.0.0.1:8000/tutor/ask', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    student_question: textToAsk,
                    history: history
                })
            });
            
            const data = await res.json();
            setHistory(prev => [...prev, data]);
            setQuestion('');
            
            // Speak the response
            speak(data.ai_response);
            
        } catch (error) {
            console.error('Tutor error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-8 right-8 z-50">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.9 }}
                        className="absolute bottom-20 right-0 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col"
                        style={{ height: '500px' }}
                    >
                        {/* Header */}
                        <div className="p-4 bg-primary-500 text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/20 rounded-xl">
                                    <MessageSquare size={20} />
                                </div>
                                <div>
                                    <h3 className="font-black text-sm uppercase tracking-wider">AI Voice Tutor</h3>
                                    <p className="text-[10px] text-white/80 font-bold">Always here to help!</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Chat Body */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {history.length === 0 && (
                                <div className="text-center py-10 space-y-4">
                                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                                        <Mic size={32} />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="font-bold text-slate-700">How can I help you today?</p>
                                        <p className="text-xs text-slate-400 px-10">Ask me anything about your lessons or science topics!</p>
                                    </div>
                                </div>
                            )}

                            {history.map((item, idx) => (
                                <div key={idx} className="space-y-4">
                                    {/* Student Question */}
                                    <div className="flex justify-end">
                                        <div className="max-w-[80%] bg-slate-100 rounded-2xl rounded-tr-none p-3 shadow-sm border border-slate-100">
                                            <p className="text-sm font-medium text-slate-700">{item.student_question}</p>
                                        </div>
                                    </div>
                                    {/* AI Response */}
                                    <div className="flex justify-start">
                                        <div className="max-w-[80%] bg-primary-50 rounded-2xl rounded-tl-none p-3 shadow-sm border border-primary-100">
                                            <p className="text-sm font-bold text-primary-900 leading-relaxed">{item.ai_response}</p>
                                            <p className="mt-3 text-[10px] font-black text-primary-400 uppercase tracking-widest border-t border-primary-100 pt-2 cursor-pointer hover:text-primary-600 transition-colors" onClick={() => speak(item.ai_response)}>
                                                Replay explanation
                                            </p>
                                        </div>
                                    </div>
                                    {/* Follow up suggestion */}
                                    <div className="flex justify-start pl-4 border-l-2 border-primary-100 italic">
                                        <button 
                                            onClick={() => {
                                                setQuestion(item.follow_up_question);
                                                handleAsk(item.follow_up_question);
                                            }}
                                            className="text-xs text-slate-400 hover:text-primary-500 transition-colors text-left"
                                        >
                                            Tip: Try asking "{item.follow_up_question}"
                                        </button>
                                    </div>
                                </div>
                            ))}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Control Bar */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
                            <div className="flex gap-2">
                                <input 
                                    type="text"
                                    value={question}
                                    onChange={(e) => setQuestion(e.target.value)}
                                    placeholder="Ask a question..."
                                    className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400/20"
                                    onKeyPress={(e) => e.key === 'Enter' && handleAsk()}
                                />
                                <button 
                                    onClick={() => handleAsk()}
                                    disabled={loading}
                                    className="p-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors shadow-lg shadow-primary-500/20 disabled:opacity-50"
                                >
                                    <Send size={18} />
                                </button>
                            </div>
                            
                            <div className="flex items-center justify-between px-2">
                                <div className="flex items-center gap-4">
                                    <button 
                                        onClick={toggleListening}
                                        className={`relative flex items-center justify-center p-3 rounded-full transition-all ${
                                            isListening 
                                            ? 'bg-red-500 text-white scale-110 shadow-lg shadow-red-500/30' 
                                            : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-sm'
                                        }`}
                                    >
                                        {isListening ? (
                                            <>
                                                <MicOff size={20} />
                                                <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-25"></span>
                                            </>
                                        ) : <Mic size={20} />}
                                    </button>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">
                                        {isListening ? 'Listening...' : (isSpeaking ? 'I am speaking...' : 'Click mic to speak')}
                                    </span>
                                </div>

                                <button 
                                    onClick={() => setIsMuted(!isMuted)}
                                    className={`p-2 rounded-lg transition-colors ${isMuted ? 'text-red-400 bg-red-50' : 'text-slate-400 hover:bg-slate-100'}`}
                                >
                                    {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(!isOpen)}
                className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all ${
                    isOpen 
                    ? 'bg-slate-800 text-white rotate-90' 
                    : 'bg-primary-500 text-white hover:bg-primary-600'
                }`}
            >
                {isOpen ? <X size={28} /> : <MessageSquare size={28} />}
                {!isOpen && !isListening && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-primary-500 border-2 border-white"></span>
                    </span>
                )}
            </motion.button>
        </div>
    );
};

export default VoiceTutor;

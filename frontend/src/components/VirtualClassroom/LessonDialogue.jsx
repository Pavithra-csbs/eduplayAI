import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Volume2, User2 } from 'lucide-react';

const LessonDialogue = ({ text, onNext, isAvatarSpeaking }) => {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    // Typewriter effect
    setDisplayedText('');
    let i = 0;
    const interval = setInterval(() => {
      if (text) {
        setDisplayedText(text.slice(0, i));
        i++;
      } else {
        clearInterval(interval);
      }
      if (text && i > text.length) clearInterval(interval);
    }, 30);
    
    // Voice Synthesis
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.1;
        // Use a friendly female voice if available
        const voices = window.speechSynthesis.getVoices();
        const friendlyVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha'));
        if (friendlyVoice) utterance.voice = friendlyVoice;
        
        window.speechSynthesis.speak(utterance);
    }

    return () => {
      clearInterval(interval);
      window.speechSynthesis.cancel();
    }
  }, [text]);

  return (
    <motion.div 
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-neutral-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl relative pointer-events-auto max-w-2xl mx-auto"
    >
      <div className="flex items-start gap-4">
        <div className="p-3 bg-blue-600/20 rounded-2xl border border-blue-500/30">
          <User2 className="w-6 h-6 text-blue-400" />
        </div>
        
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-bold text-blue-400 uppercase tracking-widest">AI Teacher</span>
            <AnimatePresence>
                {isAvatarSpeaking && (
                    <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                    >
                        <Volume2 className="w-4 h-4 text-blue-500 animate-pulse" />
                    </motion.div>
                )}
            </AnimatePresence>
          </div>
          
          <p className="text-xl text-white font-medium leading-relaxed min-h-[4rem]">
            {displayedText}
          </p>
          
          <div className="mt-6 flex justify-end">
            <button 
              onClick={onNext}
              className="group flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all font-bold active:scale-95 shadow-lg shadow-blue-600/20"
            >
              Next Concept
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default LessonDialogue;

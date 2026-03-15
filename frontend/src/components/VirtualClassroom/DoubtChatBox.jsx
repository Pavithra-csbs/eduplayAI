import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, HelpCircle, MessageSquare } from 'lucide-react';
import { contentApi as api } from '../../api';

const DoubtChatBox = ({ topic, onSpeakingChange }) => {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState(null);
  const [isAsking, setIsAsking] = useState(false);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setIsAsking(true);
    setReply(null);
    try {
      const res = await api.askAiTeacher(question, topic);
      setReply(res.data.teacher_reply);
      
      // Speak the reply
      if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(res.data.teacher_reply);
          
          utterance.onstart = () => onSpeakingChange?.(true);
          utterance.onend = () => onSpeakingChange?.(false);
          
          window.speechSynthesis.speak(utterance);
      }
    } catch (err) {
      console.error(err);
      setReply("I'm sorry, I'm having trouble thinking right now. Could you ask again?");
    } finally {
      setIsAsking(false);
      setQuestion('');
    }
  };

  return (
    <div className="fixed top-8 right-8 w-80 space-y-4 pointer-events-auto">
      <AnimatePresence>
        {reply && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-indigo-600/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-xl text-white text-sm"
          >
            <div className="flex items-center gap-2 mb-2 font-bold text-indigo-300">
              <MessageSquare className="w-4 h-4" />
              Teacher's Answer
            </div>
            {reply}
            <button 
              onClick={() => setReply(null)}
              className="mt-2 text-xs text-white/60 hover:text-white"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/10 p-4 rounded-3xl shadow-xl">
        <div className="flex items-center gap-2 mb-4 text-blue-400 font-bold text-sm">
          <HelpCircle className="w-4 h-4" />
          Ask a Doubt
        </div>
        
        <form onSubmit={handleAsk} className="relative">
          <input 
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Type your question..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors pr-12"
            disabled={isAsking}
          />
          <button 
            type="submit"
            disabled={isAsking || !question.trim()}
            className="absolute right-2 top-1.5 p-2 bg-blue-600 text-white rounded-xl disabled:opacity-50 hover:bg-blue-500 transition-all active:scale-95"
          >
            {isAsking ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
                <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default DoubtChatBox;

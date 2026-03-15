import React, { useState, useEffect, useRef } from 'react';
import { motion, Reorder, AnimatePresence } from 'framer-motion';
import api from '../../api';
import DiagramLabelGame from './DiagramLabelGame';

const DiagramGamePlayer = ({ game, diagramTitle, diagramUrl, onComplete }) => {
  const [currentAnswers, setCurrentAnswers] = useState([]);
  const [isCorrect, setIsCorrect] = useState(false);
  const [message, setMessage] = useState('');
  const [xpAwarded, setXpAwarded] = useState(0);
  const [imgScale, setImgScale] = useState({ x: 1, y: 1 });
  const imgRef = useRef(null);

  const getFullImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `http://127.0.0.1:8000${url}`;
  };

  const handleImageLoad = () => {
    if (imgRef.current) {
      const { naturalWidth, naturalHeight, clientWidth, clientHeight } = imgRef.current;
      setImgScale({
        x: clientWidth / naturalWidth,
        y: clientHeight / naturalHeight
      });
    }
  };

  // Re-calculate scale on window resize
  useEffect(() => {
    window.addEventListener('resize', handleImageLoad);
    return () => window.removeEventListener('resize', handleImageLoad);
  }, []);

  // Initialize game state based on type
  useEffect(() => {
    if (game.game_type === 'drag_drop_sequence' || game.game_type === 'sequence') {
      const stepsList = game.data?.steps || game.steps || [];
      setCurrentAnswers([...stepsList].sort(() => Math.random() - 0.5));
    } else if (game.game_type === 'labeling' || game.game_type === 'label_match') {
      const labelsList = game.data?.questions || game.labels || [];
      
      // Handle both online (AI) and offline formats
      if (typeof labelsList[0] === 'string') {
          setCurrentAnswers(labelsList.map(label => ({ 
              description: `Identify part: ${label}`, 
              label: label, 
              value: '' 
          })));
      } else if (labelsList[0]?.bbox) {
          // New offline coordinate-aware format
          setCurrentAnswers(labelsList.map(item => ({
              ...item,
              label: item.text,
              value: ''
          })));
      } else {
          setCurrentAnswers(labelsList.map(q => ({ ...q, value: '' })));
      }
    } else if (game.game_type === 'puzzle') {
      const piecesList = game.data?.pieces || game.pieces || [];
      setCurrentAnswers([...piecesList].sort(() => Math.random() - 0.5));
    }
  }, [game]);

  const checkLabeling = () => {
    const allCorrect = currentAnswers.every(ans => 
      ans.value.toLowerCase().trim() === ans.label.toLowerCase().trim()
    );
    if (allCorrect) handleSuccess(30);
    else setMessage('Some labels are incorrect. Keep trying!');
  };

  const checkSequence = () => {
    const originalSteps = game.data?.steps || game.steps || [];
    const isOrdered = currentAnswers.every((step, i) => step === originalSteps[i]);
    if (isOrdered) handleSuccess(40);
    else setMessage('The sequence isn\'t quite right yet.');
  };

  const checkPuzzle = () => {
    const originalPieces = game.data?.pieces || game.pieces || [];
    const isSolved = currentAnswers.every((piece, i) => {
        const orig = originalPieces[i];
        if (typeof piece === 'object') return piece.id === orig.id;
        return piece === orig;
    });
    if (isSolved) handleSuccess(50);
    else setMessage('The pieces aren\'t in the right places!');
  };

  const handleSuccess = async (xp) => {
    setIsCorrect(true);
    setMessage(`Correct! You've mastered the ${diagramTitle}!`);
    setXpAwarded(xp);
    try {
      const formData = new FormData();
      formData.append('game_type', game.game_type);
      await api.post('/diagram-games/complete', formData);
    } catch (err) {
      console.error('Failed to reward XP:', err);
    }
  };

  const isInteractiveLabeling = (game.game_type === 'labeling' || game.game_type === 'label_match') && currentAnswers[0]?.bbox;

  return (
    <div className="max-w-4xl mx-auto p-8 bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-inner">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">{diagramTitle}</h2>
        <p className="text-blue-300 font-medium mb-6">{game.instructions}</p>
        
        {/* NON-LABELING GAMES STILL SHOW STATIC DIAGRAM */}
        {diagramUrl && !isInteractiveLabeling && (
          <div className="relative mb-8 p-4 bg-white/5 rounded-2xl border border-white/10 group">
            <div className="relative inline-block overflow-hidden rounded-xl">
              <img 
                ref={imgRef}
                src={getFullImageUrl(diagramUrl)} 
                alt={diagramTitle} 
                onLoad={handleImageLoad}
                className="max-h-[500px] w-auto mx-auto shadow-2xl transition-transform duration-500"
              />
            </div>
            <p className="text-white/40 text-xs mt-3 italic">Reference Diagram</p>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!isCorrect ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            
            {/* INTERACTIVE DRAG & DROP GAME */}
            {isInteractiveLabeling && (
                <DiagramLabelGame 
                    diagramUrl={getFullImageUrl(game.clean_diagram_url || diagramUrl)}
                    labels={currentAnswers}
                    onComplete={() => handleSuccess(30)}
                />
            )}

            {/* LIST-BASED LABELING (Only if no bboxes available) */}
            {(game.game_type === 'labeling' || game.game_type === 'label_match') && !isInteractiveLabeling && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentAnswers.map((q, idx) => (
                  <div key={idx} className="flex items-center gap-4 bg-white/10 p-4 rounded-xl border border-white/10">
                    <span className="text-blue-200 flex-1">{q.description}</span>
                    <input
                      type="text"
                      value={q.value}
                      onChange={(e) => {
                        const newAns = [...currentAnswers];
                        newAns[idx].value = e.target.value;
                        setCurrentAnswers(newAns);
                        if (newAns.every(a => a.value.toLowerCase().trim() === a.label.toLowerCase().trim())) {
                            handleSuccess(30);
                        }
                      }}
                      className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 transition-colors w-32"
                      placeholder="..."
                    />
                  </div>
                ))}
              </div>
            )}

            {/* SHARED CHECK BUTTON FOR LABELING */}
            {(game.game_type === 'labeling' || game.game_type === 'label_match') && (
                <button onClick={checkLabeling} className="w-full mt-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-xl">
                    Check All Labels
                </button>
            )}

            {/* SEQUENCE GAME */}
            {(game.game_type === 'drag_drop_sequence' || game.game_type === 'sequence') && (
              <div>
                <Reorder.Group axis="y" values={currentAnswers} onReorder={setCurrentAnswers} className="space-y-3">
                  {currentAnswers.map((step) => (
                    <Reorder.Item key={step} value={step} className="cursor-grab active:cursor-grabbing">
                      <div className="bg-white/10 p-5 rounded-xl border border-white/10 text-white flex items-center gap-4">
                        <span className="w-8 h-8 bg-blue-500/30 rounded-full flex items-center justify-center text-blue-300 font-bold">
                           ⋮⋮
                        </span>
                        {step}
                      </div>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
                <button onClick={checkSequence} className="w-full mt-8 py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all">
                   Verify Sequence
                </button>
              </div>
            )}

            {/* PUZZLE GAME */}
            {game.game_type === 'puzzle' && (
              <div>
                <div className="grid grid-cols-2 gap-3">
                  <Reorder.Group values={currentAnswers} onReorder={setCurrentAnswers} className="contents">
                    {currentAnswers.map((piece, i) => (
                      <Reorder.Item key={typeof piece === 'object' ? piece.id : piece} value={piece} className="aspect-video cursor-move">
                        <div className="w-full h-full bg-blue-600/20 border-2 border-dashed border-blue-400/50 rounded-xl flex items-center justify-center text-2xl text-blue-300 select-none p-4 text-center">
                          {typeof piece === 'object' ? piece.name : piece}
                        </div>
                      </Reorder.Item>
                    ))}
                  </Reorder.Group>
                </div>
                <button onClick={checkPuzzle} className="w-full mt-8 py-4 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-500 transition-all">
                   Confirm Assembly
                </button>
              </div>
            )}

            {message && !isCorrect && (
              <p className="mt-6 text-center text-yellow-400 font-medium animate-bounce">{message}</p>
            )}
          </motion.div>
        ) : (
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="text-center py-12"
          >
            <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-500/30">
              <svg className="w-12 h-12 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-4xl font-bold text-white mb-2">Masterful!</h3>
            <p className="text-green-300 text-xl mb-8">{message}</p>
            <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-2xl py-4 px-8 inline-block mb-10 shadow-2xl">
               <span className="text-yellow-400 font-bold text-2xl">+{xpAwarded} XP Earned</span>
            </div>
            <br />
            <button 
              onClick={onComplete}
              className="px-12 py-4 bg-white text-blue-900 font-bold rounded-2xl hover:bg-blue-50 transition-all text-lg shadow-xl hover:scale-105 active:scale-95"
            >
              Continue Learning
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DiagramGamePlayer;

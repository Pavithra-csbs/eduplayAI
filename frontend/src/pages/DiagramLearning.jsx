import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DiagramUpload from '../components/Diagram/DiagramUpload';
import DiagramGameList from '../components/Diagram/DiagramGameList';
import DiagramGamePlayer from '../components/Diagram/DiagramGamePlayer';

const DiagramLearning = () => {
  const [view, setView] = useState('upload'); // upload, list, player
  const [gameData, setGameData] = useState(null);
  const [activeGame, setActiveGame] = useState(null);

  const handleUploadSuccess = (data) => {
    setGameData(data);
    setView('list');
  };

  const handleSelectGame = (game) => {
    setActiveGame(game);
    setView('player');
  };

  return (
    <div className="min-h-screen bg-[#0f172a] pt-24 pb-12 px-4 overflow-x-hidden">
      <div className="max-w-6xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <DiagramUpload onUploadSuccess={handleUploadSuccess} />
            </motion.div>
          )}

          {view === 'list' && (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div className="flex justify-between items-center mb-8">
                <button 
                  onClick={() => setView('upload')}
                  className="text-blue-400 font-medium flex items-center gap-2 hover:text-blue-300 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                  Upload New Diagram
                </button>
                <div className="text-center flex-1">
                  <h2 className="text-4xl font-bold text-white mb-2">{gameData.diagram_title}</h2>
                  <div className="flex flex-wrap justify-center gap-2">
                    {gameData.diagram_labels.map((label, i) => (
                      <span key={i} className="px-3 py-1 bg-blue-500/20 border border-blue-500/30 rounded-full text-blue-300 text-xs font-semibold">
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <DiagramGameList games={gameData.game_data || gameData.generated_games} onSelectGame={handleSelectGame} />
            </motion.div>
          )}

          {view === 'player' && (
            <motion.div
              key="player"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
            >
              <div className="mb-8">
                <button 
                  onClick={() => setView('list')}
                  className="text-blue-400 font-medium flex items-center gap-2 hover:text-blue-300 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                  Back to Games
                </button>
              </div>
              <DiagramGamePlayer 
                game={activeGame} 
                diagramTitle={gameData.diagram_title}
                diagramUrl={gameData.diagram_url || gameData.image_url}
                onComplete={() => setView('list')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DiagramLearning;

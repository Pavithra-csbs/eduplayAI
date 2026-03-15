import React from 'react';
import { motion } from 'framer-motion';

const DiagramGameList = ({ games, onSelectGame }) => {
  return (
    <div className="max-w-4xl mx-auto mt-12">
      <h3 className="text-2xl font-bold text-white mb-6 text-center">Your Generated Games</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {games.map((game, index) => (
          <motion.div
            key={index}
            whileHover={{ y: -8 }}
            className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 shadow-xl"
          >
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
              <span className="text-2xl">
                {game.game_type === 'labeling' && '🏷️'}
                {game.game_type === 'drag_drop_sequence' && '🔄'}
                {game.game_type === 'puzzle' && '🧩'}
              </span>
            </div>
            <h4 className="text-xl font-bold text-white mb-2 capitalize">
              {game.game_type.replace('_', ' ')}
            </h4>
            <p className="text-white/60 text-sm mb-6">
              {game.instructions}
            </p>
            <button
              onClick={() => onSelectGame(game)}
              className="w-full py-3 bg-white text-blue-900 font-bold rounded-xl hover:bg-blue-50 transition-colors"
            >
              Play Game
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default DiagramGameList;

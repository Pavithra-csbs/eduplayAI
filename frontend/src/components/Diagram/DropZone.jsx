import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const DropZone = ({ label, x, y, width, height, isHighlighted, isCorrect, placedLabel, onDrop }) => {
  return (
    <div
      className="absolute flex items-center justify-center p-1"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
        transform: 'translate(-50%, -50%)', // Center on the Coordinate
      }}
      onMouseUp={onDrop}
    >
      <div 
        className={`
          w-full h-full rounded-lg border-2 border-dashed flex items-center justify-center transition-all duration-300
          ${isCorrect 
            ? 'border-green-500 bg-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.4)]' 
            : isHighlighted 
              ? 'border-blue-400 bg-blue-400/20 scale-110 shadow-[0_0_15px_rgba(96,165,250,0.5)]' 
              : 'border-white/30 bg-black/20 hover:border-white/50'}
        `}
      >
        <AnimatePresence mode="wait">
          {placedLabel ? (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-[10px] font-bold text-white text-center px-1"
            >
              {placedLabel}
            </motion.div>
          ) : (
            <div className="w-2 h-2 rounded-full bg-white/20" />
          )}
        </AnimatePresence>
      </div>

      {/* Pulse effect for interactive feeling */}
      {!isCorrect && !placedLabel && (
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.4, 0.1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute inset-0 rounded-lg bg-blue-400/10 pointer-events-none"
        />
      )}
    </div>
  );
};

export default DropZone;

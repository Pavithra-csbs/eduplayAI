import React from 'react';
import { motion } from 'framer-motion';

const DraggableLabel = ({ label, isDragging, isLocked, isIncorrect, onClick }) => {
  return (
    <motion.div
      drag={!isLocked}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.8}
      whileDrag={{ scale: 1.1, zIndex: 50, cursor: 'grabbing' }}
      animate={isIncorrect ? { x: [0, -10, 10, -10, 10, 0] } : {}}
      transition={isIncorrect ? { duration: 0.4 } : { type: 'spring', stiffness: 300, damping: 20 }}
      onClick={onClick}
      className={`
        px-4 py-2 rounded-xl font-bold text-sm cursor-grab select-none shadow-lg transition-colors
        ${isLocked 
          ? 'bg-green-500 text-white border-2 border-green-400 cursor-default' 
          : isIncorrect 
            ? 'bg-red-500 text-white border-2 border-red-400' 
            : isDragging 
              ? 'bg-blue-400 text-white ring-4 ring-blue-500/30' 
              : 'bg-white/10 text-white border border-white/20 hover:bg-white/20'}
      `}
    >
      {label}
    </motion.div>
  );
};

export default DraggableLabel;

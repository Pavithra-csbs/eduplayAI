import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DraggableLabel from './DraggableLabel';
import DropZone from './DropZone';

const DiagramLabelGame = ({ diagramUrl, labels, onComplete }) => {
  const [placedLabels, setPlacedLabels] = useState({}); // { labelIndex: true }
  const [shuffledLabels, setShuffledLabels] = useState([]);
  const [selectedLabel, setSelectedLabel] = useState(null); // For tap-to-select mobile support
  const [incorrectIndex, setIncorrectIndex] = useState(null);
  const [imgScale, setImgScale] = useState({ x: 1, y: 1 });
  const [isFinished, setIsFinished] = useState(false);
  const imgRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    // Labels is array of { text, bbox: [x, y, w, h] }
    setShuffledLabels([...labels].sort(() => Math.random() - 0.5));
  }, [labels]);

  const handleImageLoad = () => {
    if (imgRef.current) {
      const { naturalWidth, naturalHeight, clientWidth, clientHeight } = imgRef.current;
      setImgScale({
        x: clientWidth / naturalWidth,
        y: clientHeight / naturalHeight
      });
    }
  };

  useEffect(() => {
    window.addEventListener('resize', handleImageLoad);
    return () => window.removeEventListener('resize', handleImageLoad);
  }, []);

  const handleDrop = (label, zoneIndex) => {
    const zone = labels[zoneIndex];
    if (label.text === zone.text) {
      // Correct!
      const newPlaced = { ...placedLabels };
      newPlaced[zoneIndex] = label.text;
      setPlacedLabels(newPlaced);
      setSelectedLabel(null);
      
      if (Object.keys(newPlaced).length === labels.length) {
        setIsFinished(true);
        setTimeout(onComplete, 2000);
      }
    } else {
      // Incorrect
      setIncorrectIndex(zoneIndex);
      setTimeout(() => setIncorrectIndex(null), 500);
    }
  };

  const handleLabelClick = (label) => {
      setSelectedLabel(selectedLabel?.text === label.text ? null : label);
  };

  const handleZoneClick = (zoneIndex) => {
      if (selectedLabel) {
          handleDrop(selectedLabel, zoneIndex);
      }
  };

  return (
    <div className="flex flex-col gap-8 w-full">
      {/* Diagram Section */}
      <div ref={containerRef} className="relative mx-auto bg-black/20 p-4 rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
        <div className="relative inline-block">
          <img 
            ref={imgRef}
            src={diagramUrl} 
            alt="Study the diagram and place the labels" 
            onLoad={handleImageLoad}
            className="max-h-[500px] w-auto rounded-xl pointer-events-none select-none transition-opacity duration-500"
          />
          
          {/* Drop Zones */}
          {labels.map((label, idx) => (
            <DropZone
              key={idx}
              label={label.text}
              x={label.bbox[0] * imgScale.x + (label.bbox[2] * imgScale.x / 2)}
              y={label.bbox[1] * imgScale.y + (label.bbox[3] * imgScale.y / 2)}
              width={Math.max(label.bbox[2] * imgScale.x + 20, 60)}
              height={Math.max(label.bbox[3] * imgScale.y + 10, 30)}
              isHighlighted={selectedLabel !== null}
              isCorrect={!!placedLabels[idx]}
              isIncorrect={incorrectIndex === idx}
              placedLabel={placedLabels[idx]}
              onDrop={() => selectedLabel && handleDrop(selectedLabel, idx)}
            />
          ))}
        </div>
      </div>

      {/* Label Tray */}
      <div className="bg-white/5 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-inner">
        <div className="text-center mb-4">
          <p className="text-sm text-blue-300 font-medium">
            {isFinished ? "Perfect! Diagram Mastered." : "Drag labels to their correct locations on the diagram"}
          </p>
        </div>
        
        <div className="flex flex-wrap justify-center gap-3">
          <AnimatePresence>
            {shuffledLabels.map((label, idx) => {
              const isUsed = Object.values(placedLabels).includes(label.text);
              if (isUsed) return null;

              return (
                <DraggableLabel
                  key={idx}
                  label={label.text}
                  isDragging={selectedLabel?.text === label.text}
                  isLocked={false}
                  onClick={() => handleLabelClick(label)}
                   // Framer motion handle drop via layout/proximity if needed, 
                   // but here we use the Tap/Click interface for simplicity & mobile
                />
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default DiagramLabelGame;

import React from 'react';
import { Html } from '@react-three/drei';

const SmartBoard = ({ position, content }) => {
  return (
    <group position={position}>
      {/* Board Frame */}
      <mesh castShadow>
        <boxGeometry args={[3.2, 1.8, 0.1]} />
        <meshStandardMaterial color="#111" roughness={0.5} metalness={0.8} />
      </mesh>
      
      {/* Interactive Screen Surface */}
      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={[3, 1.6]} />
        <meshStandardMaterial color="#000" emissive="#111" />
        
        {/* Render HTML content onto the 3D board */}
        <Html 
          transform 
          occlude 
          distanceFactor={1.5} 
          position={[0, 0, 0.01]}
          className="select-none pointer-events-none"
        >
          <div className="w-[800px] h-[450px] bg-black/80 backdrop-blur-xl rounded-lg p-8 flex flex-col items-center justify-center text-center border-2 border-blue-500/30 overflow-hidden">
            <h3 className="text-4xl font-bold text-blue-400 mb-6 drop-shadow-md">Lesson Board</h3>
            <div className="text-2xl text-white leading-relaxed font-medium">
              {content || "Welcome to the session!"}
            </div>
            
            {/* Minimal Board Decoration */}
            <div className="absolute bottom-4 right-4 flex gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" style={{ animationDelay: '0.2s' }} />
            </div>
          </div>
        </Html>
      </mesh>
    </group>
  );
};

export default SmartBoard;

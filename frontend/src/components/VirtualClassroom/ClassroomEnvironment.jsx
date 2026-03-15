import React from 'react';
import { DoubleSide } from 'three';

const ClassroomEnvironment = () => {
  return (
    <group>
      {/* Floor - Light Wood/Tile Texture Effect */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.01, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial 
          color="#d2b48c" 
          roughness={0.8} 
          metalness={0.1}
        />
      </mesh>

      {/* Back Wall (Behind Teacher) */}
      <mesh position={[0, 5, -5]} receiveShadow>
        <planeGeometry args={[30, 10]} />
        <meshStandardMaterial color="#f0ead6" />
      </mesh>

      {/* Left Wall with Window Cutouts (Simulated) */}
      <group position={[-10, 5, 5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh receiveShadow>
          <planeGeometry args={[20, 10]} />
          <meshStandardMaterial color="#f0ead6" side={DoubleSide} />
        </mesh>
        
        {/* "Window" Light Glows */}
        <mesh position={[0, 1, 0.01]}>
          <planeGeometry args={[4, 3]} />
          <meshBasicMaterial color="#add8e6" transparent opacity={0.6} />
        </mesh>
        <mesh position={[6, 1, 0.01]}>
          <planeGeometry args={[4, 3]} />
          <meshBasicMaterial color="#add8e6" transparent opacity={0.6} />
        </mesh>
        <mesh position={[-6, 1, 0.01]}>
          <planeGeometry args={[4, 3]} />
          <meshBasicMaterial color="#add8e6" transparent opacity={0.6} />
        </mesh>
      </group>

      {/* Right Wall */}
      <mesh position={[10, 5, 5]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[20, 10]} />
        <meshStandardMaterial color="#f0ead6" />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 10, 5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      
      {/* Teacher Podium Base */}
      <mesh position={[0, 0.1, -1.5]} receiveShadow>
        <boxGeometry args={[4, 0.2, 3]} />
        <meshStandardMaterial color="#8b4513" />
      </mesh>
    </group>
  );
};

export default ClassroomEnvironment;

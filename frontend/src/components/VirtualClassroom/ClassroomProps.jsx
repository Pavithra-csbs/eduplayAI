import React from 'react';
import { Text, Float } from '@react-three/drei';

const ClassroomProps = () => {
  return (
    <group>
      {/* Wall Clock */}
      <group position={[0, 7.5, -4.95]}>
        <mesh>
          <cylinderGeometry args={[0.6, 0.6, 0.1, 32]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="white" />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
             <cylinderGeometry args={[0.62, 0.62, 0.02, 32]} rotation={[Math.PI / 2, 0, 0]} />
             <meshStandardMaterial color="#333" />
        </mesh>
        {/* Clock Hands (Static for decoration) */}
        <mesh position={[0, 0.15, 0.07]} rotation={[0, 0, Math.PI / 6]}>
            <boxGeometry args={[0.02, 0.4, 0.01]} />
            <meshStandardMaterial color="black" />
        </mesh>
        <mesh position={[0.1, 0, 0.07]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.02, 0.3, 0.01]} />
            <meshStandardMaterial color="black" />
        </mesh>
      </group>

      {/* Bookshelf (Left Side) */}
      <group position={[-8.5, 0, -3.5]} rotation={[0, Math.PI / 6, 0]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[1.5, 3, 0.6]} />
          <meshStandardMaterial color="#5d4037" />
        </mesh>
        {/* Books (randomized colors) */}
        {[...Array(12)].map((_, i) => (
            <mesh key={i} position={[(i % 3) * 0.3 - 0.3, Math.floor(i/3) * 0.6 + 0.3, 0.1]} castShadow>
                <boxGeometry args={[0.2, 0.5, 0.4]} />
                <meshStandardMaterial color={['#c0392b', '#2980b9', '#27ae60', '#f1c40f'][i % 4]} />
            </mesh>
        ))}
      </group>

      {/* Posters on walls */}
      <group position={[-9.9, 5, 2]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
              <planeGeometry args={[2, 2.5]} />
              <meshStandardMaterial color="#ffffff" />
          </mesh>
          <Text 
            position={[0, 0, 0.01]} 
            fontSize={0.2} 
            color="#333" 
            anchorX="center" 
            anchorY="middle"
          >
            SCIENCE: PHOTOSYNTHESIS
          </Text>
      </group>
      
      <group position={[9.9, 5, 2]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh>
              <planeGeometry args={[2, 2.5]} />
              <meshStandardMaterial color="#ffffff" />
          </mesh>
          <Text 
            position={[0, 0, 0.01]} 
            fontSize={0.2} 
            color="#333" 
            anchorX="center" 
            anchorY="middle"
          >
            WORLD MAP
          </Text>
      </group>
    </group>
  );
};

export default ClassroomProps;

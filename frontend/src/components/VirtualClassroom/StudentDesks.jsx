import React from 'react';

const Desk = ({ position }) => {
  return (
    <group position={position}>
      {/* Desk Top */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[1.2, 0.05, 0.6]} />
        <meshStandardMaterial color="#5d4037" />
      </mesh>
      {/* Legs (Simplified) */}
      <mesh position={[-0.5, 0.35, 0.2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.7]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0.5, 0.35, 0.2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.7]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[-0.5, 0.35, -0.2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.7]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0.5, 0.35, -0.2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.7]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      
      {/* Chair (Simplified) */}
      <group position={[0, 0, 0.7]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.5, 0.05, 0.5]} />
          <meshStandardMaterial color="#2d2d2d" />
        </mesh>
        <mesh position={[0, 0.8, 0.22]} castShadow>
          <boxGeometry args={[0.5, 0.4, 0.05]} />
          <meshStandardMaterial color="#2d2d2d" />
        </mesh>
      </group>
    </group>
  );
};

const StudentDesks = () => {
    const rows = 3;
    const cols = 4;
    const spacingX = 2.5;
    const spacingZ = 2.5;
    
    const desks = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            desks.push(
                <Desk 
                    key={`desk-${r}-${c}`} 
                    position={[
                        (c - (cols-1)/2) * spacingX, 
                        0, 
                        3 + r * spacingZ
                    ]} 
                />
            );
        }
    }

    return <group>{desks}</group>;
};

export default StudentDesks;

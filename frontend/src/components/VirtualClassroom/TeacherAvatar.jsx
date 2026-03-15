import React, { useEffect, useRef, useState } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

// Using a stable, verified model from Three.js examples as a reliable base
const AVATAR_URL = "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/RobotExpressive/RobotExpressive.glb";

const TeacherAvatar = ({ position, isSpeaking, isPointing }) => {
  const group = useRef();
  const [loadError, setLoadError] = useState(false);
  
  // Use trial loading or internal error state for the loader
  const { scene, animations } = useGLTF(AVATAR_URL, undefined, (err) => {
    console.error("Failed to load teacher model:", err);
    setLoadError(true);
  });
  
  const { actions } = useAnimations(animations, group);

  // Map common animations for RobotExpressive.glb
  const idleAction = actions?.Idle;
  const talkAction = actions?.Wave; // Using Wave as a talking gesture surrogate
  const pointAction = actions?.ThumbsUp; // Using ThumbsUp for pointing

  useEffect(() => {
    if (loadError || !actions) return;

    // Reset and fade out all to start fresh
    Object.values(actions).forEach(action => action?.fadeOut(0.2));

    if (isPointing && pointAction) {
      pointAction.reset().fadeIn(0.2).play();
    } else if (isSpeaking && talkAction) {
      talkAction.reset().fadeIn(0.2).play();
    } else if (idleAction) {
      idleAction.reset().fadeIn(0.2).play();
    }

    return () => {
        Object.values(actions).forEach(action => action?.fadeOut(0.2));
    };
  }, [isSpeaking, isPointing, actions, idleAction, talkAction, pointAction, loadError]);

  useFrame((state) => {
    if (group.current) {
        // Gentle breathing/floating effect
        group.current.position.y = position[1] + Math.sin(state.clock.elapsedTime) * 0.05;
        
        // Face the camera slightly
        group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  // Visual Fallback if model fails to load
  if (loadError) {
    return (
      <group ref={group} position={position}>
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshStandardMaterial color="#3b82f6" emissive="#1e40af" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 1.9, 0]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshStandardMaterial color="#60a5fa" emissive="#3b82f6" />
        </mesh>
        <pointLight position={[0, 2, 0]} intensity={0.5} color="#60a5fa" />
      </group>
    );
  }

  return (
    <group ref={group} position={position} dispose={null}>
      {scene && <primitive object={scene} scale={0.6} />}
    </group>
  );
};

// Preload the verified model
useGLTF.preload(AVATAR_URL);

export default TeacherAvatar;

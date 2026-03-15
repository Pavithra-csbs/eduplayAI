import React, { useState, useEffect, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, Stars, Float, ContactShadows } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import TeacherAvatar from './TeacherAvatar';
import SmartBoard from './SmartBoard';
import ClassroomEnvironment from './ClassroomEnvironment';
import StudentDesks from './StudentDesks';
import ClassroomProps from './ClassroomProps';
import LessonDialogue from './LessonDialogue';
import DoubtChatBox from './DoubtChatBox';

const VirtualClassroom = ({ lessonData, onGameTrigger }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);
  const [isPointing, setIsPointing] = useState(false);
  const [sceneLoaded, setSceneLoaded] = useState(false);

  const [error, setError] = useState(null);

  const [isDoubtSpeaking, setIsDoubtSpeaking] = useState(false);

  // Handle pointing gesture when step changes
  useEffect(() => {
    setIsPointing(true);
    const timer = setTimeout(() => setIsPointing(false), 3000); // Point for 3 seconds
    return () => clearTimeout(timer);
  }, [currentStep]);

  if (error || !lessonData || !lessonData.dialogue) {
    return (
      <div className="p-8 bg-neutral-900 min-h-screen text-white flex flex-col items-center justify-center gap-4 text-center">
        <h2 className="text-2xl font-bold">Classroom Data Unavailable</h2>
        <p className="text-slate-400 max-w-md">
          {error?.message || "We couldn't load the lesson dialogue. The AI Teacher might be taking a break."}
        </p>
        <div className="flex gap-4">
            <button onClick={() => window.location.reload()} className="px-6 py-2 bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors">Retry</button>
            <button onClick={() => window.location.href = '/app'} className="px-6 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">Go Back</button>
        </div>
      </div>
    );
  }

  // Nested component to signal when Suspense has resolved
  const SceneController = () => {
    useEffect(() => {
      setSceneLoaded(true);
    }, []);
    return null;
  };

  // Manual catch-all for potential canvas initialization errors
  try {
    return (
      <div className="relative w-full h-screen bg-neutral-900 overflow-hidden">
        {/* 3D Scene */}
        <Canvas 
          shadows 
          onError={(e) => {
            console.warn("Canvas warning encountered:", e);
            // Don't set hard error state here unless it's a mount-level failure
          }}
        >
          <Suspense fallback={null}>
            <SceneController />
            <PerspectiveCamera makeDefault position={[0, 2, 6]} fov={50} />
            <OrbitControls 
              enablePan={false} 
              maxPolarAngle={Math.PI / 1.8} 
              minDistance={3} 
              maxDistance={10} 
              target={[0, 1.2, 0]}
            />
            
            {/* Environment & Lighting */}
            <Environment preset="apartment" />
            <ambientLight intensity={0.4} />
            
            {/* Ceiling Lights (PointLights) */}
            <pointLight position={[0, 8, 2]} intensity={0.6} castShadow />
            <pointLight position={[0, 8, -3]} intensity={0.6} castShadow />
            
            {/* "Sunlight" from Window (DirectionalLight) */}
            <directionalLight 
              position={[-15, 8, 5]} 
              intensity={1.2} 
              castShadow 
              shadow-mapSize={[1024, 1024]}
            />
            
            {/* Classroom Elements */}
            <group position={[0, 0, 0]}>
              <ClassroomEnvironment />
              <ClassroomProps />
              <StudentDesks />
              
              {/* AI Teacher Avatar - Friendly Anime Character */}
              <TeacherAvatar 
                position={[0, 0, -1.5]} 
                isSpeaking={isAvatarSpeaking || isDoubtSpeaking} 
                isPointing={isPointing}
              />
              
              {/* Smart Board - Mounted on Back Wall */}
              <SmartBoard 
                position={[0, 3.2, -4.9]} 
                content={lessonData.dialogue[currentStep]} 
              />
            </group>
          </Suspense>
        </Canvas>

        {/* UI Overlays */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="max-w-7xl mx-auto h-full p-8 flex flex-col justify-end gap-8">
            
            {/* Lesson Dialogue */}
            <LessonDialogue 
              text={lessonData.dialogue[currentStep]} 
              onNext={() => {
                if (currentStep < lessonData.dialogue.length - 1) {
                  setCurrentStep(prev => prev + 1);
                  setIsAvatarSpeaking(true);
                } else {
                  onGameTrigger();
                }
              }}
              isAvatarSpeaking={isAvatarSpeaking}
            />

            {/* Doubt Chat Box (Interactive) */}
            <DoubtChatBox 
              topic={lessonData.lesson_title} 
              onSpeakingChange={setIsDoubtSpeaking}
            />
          </div>
        </div>

        {/* Entrance Animation */}
        <AnimatePresence>
          {!sceneLoaded && (
            <motion.div 
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-neutral-900 z-50 flex items-center justify-center"
            >
              <div className="text-center">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full mb-4 mx-auto"
                />
                <p className="text-blue-400 font-medium animate-pulse text-lg">Entering Virtual Classroom...</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  } catch (err) {
    console.error("3D Scene Crash:", err);
    return (
        <div className="p-8 bg-neutral-900 min-h-screen text-white flex flex-col items-center justify-center gap-4 text-center">
          <h2 className="text-2xl font-bold">3D Scene Error</h2>
          <p className="text-slate-400 max-w-md">
            The virtual classroom crashed during initialization. This can happen due to GPU issues or missing assets.
          </p>
          <button onClick={() => window.location.reload()} className="px-6 py-2 bg-blue-600 rounded-lg">Retry Classroom</button>
        </div>
    );
  }
};

export default VirtualClassroom;

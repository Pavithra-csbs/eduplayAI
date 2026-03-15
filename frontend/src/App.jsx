import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Learning from './pages/Learning';
import Game from './pages/Game';
import Leaderboard from './pages/Leaderboard';
import AdminUpload from './pages/AdminUpload';
import Profile from './pages/Profile';
import Battle from './pages/Battle';
import DiagramGenerator from './pages/DiagramGenerator';
import DiagramLearning from './pages/DiagramLearning';
import VirtualClassroom from './components/VirtualClassroom/VirtualClassroom';
import { contentApi } from './api';
import Layout from './components/Layout';

// Global Error Boundary to catch silent crashes
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Global crash captured:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-8">
          <div className="max-w-2xl w-full bg-slate-800 rounded-3xl p-8 border border-red-500/30 shadow-2xl">
            <h1 className="text-3xl font-bold text-red-400 mb-4">Application Crash</h1>
            <p className="text-slate-300 mb-6">EduPlay AI encountered a critical error. Please see details below:</p>
            <div className="bg-black/50 p-4 rounded-xl font-mono text-sm text-red-300 mb-6 overflow-auto max-h-60">
              {this.state.error?.toString()}
            </div>
            <button 
              onClick={() => window.location.reload()} 
              className="w-full py-4 bg-red-600 hover:bg-red-500 rounded-2xl font-bold transition-all shadow-lg shadow-red-600/20"
            >
              Restart Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  return user ? children : <Navigate to="/login" />;
};

// Minimal Wrapper to bridge existing lesson context to 3D Scene
const VirtualClassroomWrapper = () => {
  const { topicId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [classroomData, setClassroomData] = useState(null);

  useEffect(() => {
    const fetchClassroomData = async () => {
      setLoading(true);
      try {
        const res = await contentApi.getVirtualClassroomLesson(topicId);
        setClassroomData(res.data);
      } catch (err) {
        console.error("Failed to load classroom data:", err);
        setError("AI Teacher is currently unavailable. Please try again later!");
      } finally {
        setLoading(false);
      }
    };
    fetchClassroomData();
  }, [topicId]);

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
      <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
      <p className="text-slate-500 font-bold animate-pulse">Preparing the 3D Classroom...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="card max-w-md text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Oops!</h2>
        <p className="text-slate-600">{error}</p>
        <button onClick={() => window.location.href = '/app'} className="btn btn-primary w-full">Back to Dashboard</button>
      </div>
    </div>
  );

  return (
    <VirtualClassroom 
      lessonData={classroomData} 
      onGameTrigger={() => {
        // Find existing game for this topic if possible, or go to diagram games
        window.location.href = `/app/learning/${topicId}`; 
      }}
    />
  );
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/virtual-classroom/:topicId" element={
              <PrivateRoute>
                <VirtualClassroomWrapper />
              </PrivateRoute>
            } />

            <Route path="/app" element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }>
              <Route index element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="learning/:topicId" element={<Learning />} />
              <Route path="game/:gameId" element={<Game />} />
              <Route path="battle/:topicId" element={<Battle />} />
              <Route path="leaderboard" element={<Leaderboard />} />
              <Route path="diagram-generator" element={<DiagramGenerator />} />
              <Route path="diagram-games" element={<DiagramLearning />} />
              <Route path="admin/upload" element={<AdminUpload />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;

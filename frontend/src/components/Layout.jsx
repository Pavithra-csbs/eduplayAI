import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    BookOpen,
    Trophy,
    LogOut,
    Settings,
    User as UserIcon,
    PlayCircle,
    Sparkles,
    BrainCircuit
} from 'lucide-react';
import VoiceTutor from './VoiceTutor';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const navItems = [
        { name: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/app' },
        { name: 'AI Profile', icon: <BrainCircuit size={20} />, path: '/app/profile' },
        { name: 'Leaderboard', icon: <Trophy size={20} />, path: '/app/leaderboard' },
        { name: 'AI Textbook', icon: <BookOpen size={20} />, path: '/app/admin/upload' },
    ];

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm">
                <div className="p-6">
                    <Link to="/app" className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                            <PlayCircle size={24} />
                        </div>
                        <span className="text-xl font-display font-bold gradient-text">EduPlay AI</span>
                    </Link>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-1">
                    {navItems.map((item) => (
                        <Link
                            key={item.name}
                            to={item.path}
                            className="flex items-center gap-3 px-4 py-3 text-slate-600 hover:bg-slate-50 hover:text-primary-600 rounded-2xl transition-all duration-200 group"
                        >
                            <span className="group-hover:scale-110 transition-transform">{item.icon}</span>
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    ))}
                </nav>

                <div className="p-4 border-t border-slate-100">
                    <div className="bg-slate-50 p-4 rounded-2xl flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-600">
                            <UserIcon size={20} />
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold truncate text-slate-800">{user?.name || 'Student'}</p>
                            <p className="text-xs text-slate-500 truncate">Grade {user?.class_level || 6}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-red-50 hover:text-red-600 rounded-2xl transition-all duration-200 mt-2"
                    >
                        <LogOut size={20} />
                        <span className="font-medium">Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                <header className="h-16 bg-white/80 glass border-b border-slate-200 sticky top-0 z-10 flex items-center justify-between px-8">
                    <h2 className="text-lg font-bold text-slate-800">Welcome back, {user?.name}!</h2>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 px-4 py-1.5 bg-accent-50 text-accent-700 rounded-full text-sm font-bold border border-accent-100">
                            <Trophy size={16} />
                            <span>{user?.total_score || 0} XP</span>
                        </div>
                        {user?.mission_points > 0 && (
                            <div className="flex items-center gap-2 px-4 py-1.5 bg-green-50 text-green-700 rounded-full text-sm font-bold border border-green-100">
                                <Sparkles size={16} />
                                <span>{user.mission_points} Mission Pts</span>
                            </div>
                        )}
                    </div>
                </header>

                <div className="p-8 pb-32">
                    <Outlet />
                </div>
                <VoiceTutor />
            </main>
        </div>
    );
};

export default Layout;

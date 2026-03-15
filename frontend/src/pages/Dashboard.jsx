import React, { useState, useEffect } from 'react';
import { contentApi } from '../api';
import {
    Book,
    ChevronRight,
    Gamepad2,
    Sparkles,
    Activity,
    Award
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Dashboard = () => {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        contentApi.getSubjects()
            .then(res => setSubjects(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="flex items-center justify-center h-full text-slate-500 font-medium">Loading Subjects...</div>;

    return (
        <div className="space-y-10">
            {/* Stats Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card border-l-8 border-primary-500">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary-100 text-primary-600 rounded-2xl">
                            <Activity size={24} />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium">Topics Mastered</p>
                            <p className="text-3xl font-bold font-display">12</p>
                        </div>
                    </div>
                </div>
                <div className="card border-l-8 border-secondary-500">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-secondary-100 text-secondary-600 rounded-2xl">
                            <Gamepad2 size={24} />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium">Games Played</p>
                            <p className="text-3xl font-bold font-display">48</p>
                        </div>
                    </div>
                </div>
                <div className="card border-l-8 border-accent-500">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-accent-100 text-accent-600 rounded-2xl">
                            <Award size={24} />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium">Average Accuracy</p>
                            <p className="text-3xl font-bold font-display">85%</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Action Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="card bg-gradient-to-r from-primary-600 to-secondary-600 text-white border-none p-8 flex flex-col items-start justify-between gap-6"
                >
                    <div className="space-y-2">
                        <h3 className="text-2xl font-black font-display flex items-center gap-2">
                            <Sparkles />
                            3D Virtual Classroom
                        </h3>
                        <p className="text-primary-100 font-medium max-w-md">
                            Step into a futuristic 3D classroom. Learn from your AI teacher, watch live board demonstrations, and ask questions in real-time!
                        </p>
                    </div>
                    <Link 
                        to={subjects.length > 0 && subjects[0].topics.length > 0 
                            ? `/virtual-classroom/${subjects[0].topics[0].id}` 
                            : "/virtual-classroom/1" // Fallback to a default if possible
                        }
                        className="px-8 py-4 bg-white text-primary-600 font-black rounded-2xl shadow-xl hover:bg-slate-50 transition-all active:scale-95 whitespace-nowrap"
                    >
                        Enter Classroom
                    </Link>
                </motion.div>

                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="card bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-none p-8 flex flex-col items-start justify-between gap-6"
                >
                    <div className="space-y-2">
                        <h3 className="text-2xl font-black font-display flex items-center gap-2">
                            <Gamepad2 />
                            Diagram to Game Explorer
                        </h3>
                        <p className="text-indigo-100 font-medium max-w-md">
                            Upload a photo of your textbook diagram and let our AI turn it into an interactive labeling game!
                        </p>
                    </div>
                    <Link 
                        to="/app/diagram-games"
                        className="px-8 py-4 bg-white text-indigo-600 font-black rounded-2xl shadow-xl hover:bg-slate-50 transition-all active:scale-95 whitespace-nowrap"
                    >
                        Try It Now
                    </Link>
                </motion.div>
            </div>

            {/* Subjects Section */}
            <div className="space-y-6">
                <h3 className="text-2xl font-bold font-display text-slate-800 flex items-center gap-2">
                    <Book className="text-primary-500" />
                    My Subjects
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {subjects.map((subject, idx) => (
                        <motion.div
                            key={subject.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="card group hover:border-primary-200"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <div className="p-3 bg-primary-50 text-primary-500 rounded-2xl group-hover:scale-110 transition-transform">
                                    <Sparkles size={24} />
                                </div>
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{subject.topics.length} Topics</span>
                            </div>

                            <h4 className="text-xl font-bold mb-4">{subject.name}</h4>

                            <div className="space-y-3 mb-6">
                                {subject.topics.slice(0, 3).map(topic => (
                                    <Link
                                        key={topic.id}
                                        to={`/app/learning/${topic.id}`}
                                        className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors group/item"
                                    >
                                        <span className="text-sm font-medium">{topic.name}</span>
                                        <ChevronRight size={16} className="text-slate-300 group-hover/item:text-primary-500 group-hover/item:translate-x-1 transition-all" />
                                    </Link>
                                ))}
                            </div>

                            <button className="w-full text-center py-2 text-primary-600 font-bold text-sm bg-primary-50 rounded-xl hover:bg-primary-100 transition-colors">
                                View All Topics
                            </button>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;

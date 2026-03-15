import React from 'react';
import { Link } from 'react-router-dom';
import { PlayCircle, Star, Target, Zap, Rocket, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

const Home = () => {
    return (
        <div className="min-h-screen bg-white">
            {/* Navbar */}
            <nav className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                        <PlayCircle size={24} />
                    </div>
                    <span className="text-2xl font-display font-bold gradient-text">EduPlay AI</span>
                </div>
                <div className="hidden md:flex items-center gap-8 text-slate-600 font-medium">
                    <a href="#features" className="hover:text-primary-600 transition-colors">Features</a>
                    <a href="#subjects" className="hover:text-primary-600 transition-colors">Subjects</a>
                    <a href="#about" className="hover:text-primary-600 transition-colors">About</a>
                </div>
                <div className="flex items-center gap-4">
                    <Link to="/login" className="px-6 py-2 text-primary-600 font-bold hover:text-primary-700">Login</Link>
                    <Link to="/register" className="btn btn-primary">Join for Free</Link>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-6 py-20 flex flex-col md:flex-row items-center gap-12">
                <div className="flex-1 space-y-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-full font-bold text-sm"
                    >
                        <Zap size={16} className="fill-primary-500" />
                        <span>AI-Powered Learning for Kids</span>
                    </motion.div>

                    <h1 className="text-5xl md:text-7xl font-display font-extrabold leading-tight">
                        Learn with <span className="gradient-text">Joy</span>, <br />
                        Play with <span className="text-secondary-500 underline decoration-secondary-200 decoration-8 underline-offset-8">Purpose</span>.
                    </h1>

                    <p className="text-xl text-slate-600 leading-relaxed max-w-lg">
                        EduPlay AI transforms academic topics into interactive games. Master subjects through AI-generated lessons and reinforce knowledge with fun puzzles!
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                        <Link to="/register" className="btn btn-primary text-lg px-8 py-4">
                            Start Learning Now
                            <ChevronRight size={20} />
                        </Link>
                        <button className="btn bg-white border-2 border-slate-100 hover:border-primary-100 text-slate-700 px-8">
                            Watch Demo
                        </button>
                    </div>

                    <div className="flex items-center gap-6 pt-8">
                        <div className="flex -space-x-4">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="w-12 h-12 rounded-full border-4 border-white bg-slate-200">
                                    <img src={`https://i.pravatar.cc/150?u=${i}`} alt="user" className="rounded-full" />
                                </div>
                            ))}
                        </div>
                        <p className="text-slate-500 text-sm font-medium">Joined by <span className="text-slate-900 font-bold">12,000+</span> curious students</p>
                    </div>
                </div>

                <div className="flex-1 relative">
                    <div className="absolute top-0 right-0 w-72 h-72 bg-primary-400/20 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-72 h-72 bg-secondary-400/20 rounded-full blur-3xl"></div>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2 }}
                        className="relative bg-white rounded-[3rem] shadow-2xl p-8 border border-slate-100"
                    >
                        <div className="grid grid-cols-2 gap-4">
                            <div className="card bg-primary-50 border-primary-100 flex flex-col items-center justify-center gap-3">
                                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-primary-500 shadow-md">
                                    <Rocket size={32} />
                                </div>
                                <p className="font-bold text-primary-800">Gamified</p>
                            </div>
                            <div className="card bg-secondary-50 border-secondary-100 flex flex-col items-center justify-center gap-3">
                                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-secondary-500 shadow-md">
                                    <Target size={32} />
                                </div>
                                <p className="font-bold text-secondary-800">Adaptive</p>
                            </div>
                            <div className="col-span-2 card bg-accent-50 border-accent-100 flex items-center gap-6">
                                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-accent-500 shadow-md flex-shrink-0">
                                    <Star size={32} fill="currentColor" />
                                </div>
                                <div>
                                    <p className="font-bold text-accent-800 text-lg">AI Generated</p>
                                    <p className="text-accent-600 text-sm">Dynamic games for every topic!</p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default Home;

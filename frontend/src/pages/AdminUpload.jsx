import React, { useState } from 'react';
import {
    Upload,
    FileText,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Sparkles,
    ChevronLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const AdminUpload = () => {
    const [file, setFile] = useState(null);
    const [subject, setSubject] = useState('');
    const [grade, setGrade] = useState(6);
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState(null); // 'success', 'error'
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setStatus(null);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file || !subject) return;

        setUploading(true);
        setStatus(null);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('subject_name', subject);
        formData.append('grade', grade);

        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('http://127.0.0.1:8000/admin/upload/textbook', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${token}`
                }
            });
            setStatus('success');
            setMessage(res.data.message);
            setFile(null);
            setSubject('');
        } catch (err) {
            console.error(err);
            setStatus('error');
            setMessage(err.response?.data?.detail || 'Failed to process textbook.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <button
                onClick={() => navigate('/app')}
                className="flex items-center gap-2 text-slate-500 font-bold hover:text-primary-600 transition-colors"
            >
                <ChevronLeft size={20} />
                Back to Dashboard
            </button>

            <div className="text-center space-y-2">
                <h1 className="text-4xl font-display font-black text-slate-800">AI Textbook Converter</h1>
                <p className="text-slate-500 font-medium text-lg">Upload a chapter & let AI create the games!</p>
            </div>

            <form onSubmit={handleUpload} className="card p-10 space-y-6 shadow-2xl border-2 border-primary-50">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Subject Name</label>
                        <input
                            type="text"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="e.g. Science, History"
                            className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-4 focus:ring-primary-100 outline-none transition-all font-medium"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Grade Level</label>
                        <select
                            value={grade}
                            onChange={(e) => setGrade(parseInt(e.target.value))}
                            className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-4 focus:ring-primary-100 outline-none transition-all font-medium"
                        >
                            {[6, 7, 8, 9, 10].map(g => (
                                <option key={g} value={g}>Grade {g}</option>
                            ))}
                        </select>
                    </div>

                    <div className="relative group">
                        <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Textbook PDF</label>
                        <div className={`relative border-2 border-dashed rounded-3xl p-10 text-center transition-all ${file ? 'border-primary-500 bg-primary-50' : 'border-slate-200 hover:border-primary-300'
                            }`}>
                            <input
                                type="file"
                                accept=".pdf"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                required
                            />
                            <div className="space-y-3">
                                <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${file ? 'bg-primary-500 text-white' : 'bg-slate-100 text-slate-400'
                                    }`}>
                                    <Upload size={32} />
                                </div>
                                <div>
                                    <p className="text-slate-700 font-bold">{file ? file.name : 'Click to select PDF or drag and drop'}</p>
                                    <p className="text-slate-400 text-sm font-medium">Only PDF files are supported</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={uploading || !file || !subject}
                    className="w-full btn btn-primary py-5 text-xl shadow-primary-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {uploading ? (
                        <>
                            <Loader2 className="animate-spin" />
                            AI is Reading Chapter...
                        </>
                    ) : (
                        <>
                            Convert to Learning Games
                            <Sparkles size={24} />
                        </>
                    )}
                </button>

                {status && (
                    <div className={`p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${status === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                        }`}>
                        {status === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                        <p className="font-bold text-sm">{message}</p>
                    </div>
                )}
            </form>

            <div className="bg-primary-50 p-6 rounded-3xl flex items-start gap-4 border border-primary-100">
                <FileText className="text-primary-500 mt-1 shrink-0" />
                <div className="space-y-1">
                    <p className="text-primary-900 font-bold">Pro Tip!</p>
                    <p className="text-primary-700 text-sm font-medium leading-relaxed">
                        For best results, upload one chapter at a time. The AI works best when it can focus on specific concepts to generate more accurate quizzes and games.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AdminUpload;

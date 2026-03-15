import axios from 'axios';

const api = axios.create({
    baseURL: 'http://127.0.0.1:8000',
});

// Add interceptor for JWT
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const authApi = {
    login: (email, password) => {
        const formData = new FormData();
        formData.append('username', email);
        formData.append('password', password);
        return api.post('/token', formData);
    },
    register: (userData) => api.post('/register', userData),
    getProfile: () => api.get('/user/progress'),
};

export const contentApi = {
    getSubjects: () => api.get('/subjects'),
    getTopics: (subjectId) => api.get(`/topics/${subjectId}`),
    getLesson: (topicId) => api.get(`/lesson/${topicId}`),
    getMissions: (topicId) => api.get(`/missions/${topicId}`),
    submitMission: (missionId, formData) => api.post(`/missions/submit/${missionId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    getGames: (topicId) => api.get(`/games/${topicId}`),
    refreshLesson: (topicId) => api.post(`/lesson/${topicId}/internal_refresh`),
    getGameById: (gameId) => api.get(`/games/id/${gameId}`),
    generateGame: (topicId, type) => api.post(`/games/generate/${topicId}?game_type=${type}`),
    saveScore: (scoreData) => api.post('/scores', scoreData),
    getLeaderboard: () => api.get('/leaderboard'),
    getAdaptiveInfo: (gameId) => api.get(`/games/adaptive/${gameId}`),
    generateAdaptiveContent: (gameId) => api.post(`/games/adaptive/generate/${gameId}`),
    createCustomGame: (topicId, idea) => api.post(`/games/custom/create/${topicId}`, { idea }),
    getLearningTwinProfile: () => api.get('/learning-twin/profile'),
    matchBattle: (topicId) => api.get(`/battles/match/${topicId}`),
    getBattleLeaderboard: () => api.get('/leaderboard'),
    getDiagramGame: (diagId, idx) => api.get(`/diagram/game/${diagId}/${idx}`),
    getVirtualClassroomLesson: (topicId) => api.get(`/virtual-classroom/lesson/${topicId}`),
    askAiTeacher: (question, topic, grade = "Class 10") => api.post('/ask-ai-teacher', { 
        student_question: question, 
        topic: topic, 
        grade: grade 
    }),
};

export default api;

# EduPlay AI

EduPlay AI is a gamified educational platform for school students (Grades 6-10). It uses AI to transform standard textbook content into 3D Virtual Classrooms, Interactive Diagram Games, and Multiplayer Learning Battles.

## Key Features
- **3D AI Virtual Classroom**: Immersive learning with an AI teacher.
- **Diagram-to-Game Generator**: Turn textbook diagrams into interactive games.
- **Multiplayer Battles**: PvP quizzes with real-time leaderboards.
- **Voice Tutor**: AI voice assistant for clearing doubts.
- **Adaptive Learning**: Personalized difficulty based on student performance.

## Tech Stack
- **Frontend**: React, Three.js, Tailwind CSS, Framer Motion.
- **Backend**: FastAPI, PostgreSQL, SQLAlchemy, WebSockets.
- **AI**: Gemini 2.0, Groq (Llama), OpenAI.

## Installation

### Backend
1. `cd backend`
2. `pip install -r requirements.txt`
3. Create a `.env` file with your API keys (GROQ_API_KEY, GEMINI_API_KEY, DATABASE_URL).
4. `python main.py` or `uvicorn main:app --reload`

### Frontend
1. `cd frontend`
2. `npm install`
3. `npm run dev`

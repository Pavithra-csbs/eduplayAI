from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Request, WebSocket, WebSocketDisconnect, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
import models, schemas, auth, database, ai_service, pdf_service
from database import engine, get_db
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
import os, json, asyncio
from datetime import datetime

from fastapi.staticfiles import StaticFiles

app = FastAPI(title="EduPlay AI API")

# Mount uploads directory
if not os.path.exists("uploads"):
    os.makedirs("uploads")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Initialize Database
models.Base.metadata.create_all(bind=engine)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- BATTLE REAL-TIME MANAGER ---
class BattleManager:
    def __init__(self):
        self.active_connections: Dict[int, Dict[int, WebSocket]] = {} # battle_id -> {user_id: websocket}

    async def connect(self, battle_id: int, user_id: int, websocket: WebSocket):
        await websocket.accept()
        if battle_id not in self.active_connections:
            self.active_connections[battle_id] = {}
        self.active_connections[battle_id][user_id] = websocket

    def disconnect(self, battle_id: int, user_id: int):
        if battle_id in self.active_connections:
            # Use pop to avoid linter deletion errors
            self.active_connections[battle_id].pop(user_id, None)
            if not self.active_connections[battle_id]:
                self.active_connections.pop(battle_id, None)

    async def broadcast_to_battle(self, battle_id: int, message: dict):
        if battle_id in self.active_connections:
            for ws in self.active_connections[battle_id].values():
                await ws.send_json(message)

battle_manager = BattleManager()
matching_queues: Dict[int, List[int]] = {} # topic_id -> list of user_ids waiting
matched_players: Dict[int, int] = {} # user_id -> battle_id


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = schemas.TokenData(email=email)
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.email == token_data.email).first()
    if user is None:
        raise credentials_exception
    return user

@app.get("/")
async def root():
    return {"message": "Welcome to EduPlay AI API", "status": "online"}

# --- AUTH ROUTES ---

@app.post("/register", response_model=schemas.User)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    print(f"DEBUG: Registration attempt for email: {user.email}")
    try:
        db_user = db.query(models.User).filter(models.User.email == user.email).first()
        if db_user:
            print(f"DEBUG: Email already registered: {user.email}")
            raise HTTPException(status_code=400, detail="Email already registered")
        
        hashed_password = auth.get_password_hash(user.password)
        new_user = models.User(
            name=user.name,
            email=user.email,
            hashed_password=hashed_password,
            role=user.role,
            class_level=user.class_level
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        print(f"DEBUG: Successfully registered: {user.email}")
        return new_user
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"ERROR: Registration failed for {user.email}:\n{error_trace}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

# --- CONTENT & GAME ROUTES ---

@app.get("/subjects", response_model=List[schemas.Subject])
def get_subjects(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Subject).filter(models.Subject.class_level == current_user.class_level).all()

@app.get("/topics/{subject_id}", response_model=List[schemas.Topic])
def get_topics(subject_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Topic).filter(
        models.Topic.subject_id == subject_id,
        models.Topic.class_level == current_user.class_level
    ).all()

@app.get("/lesson/{topic_id}")
async def get_lesson(topic_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    if not topic.description:
        try:
            # Generate lesson if it doesn't exist
            grade = current_user.class_level or 6
            lesson = await ai_service.AIService.generate_lesson(topic.name, grade)
            topic.description = lesson["content"]
            db.commit()
            db.refresh(topic)
        except Exception as e:
            print(f"AI Generation Error: {e}")
            # Fallback content if AI fails
            return {
                "topic": topic.name, 
                "content": f"### {topic.name} (Fallback Lesson)\n\nWe're currently having trouble connecting to our AI teacher. \n\n**Key Concepts:**\n- We're working hard to restore full AI functionality.\n- In the meantime, you can explore this topic further or try again in a few minutes.\n\n*Note: If you are the developer, please check your AI API keys in the `.env` file.*"
            }
    
    return {"topic": topic.name, "content": topic.description}

@app.post("/lesson/{topic_id}/internal_refresh")
async def refresh_lesson(topic_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    # Force regeneration with new detailed prompt
    grade = current_user.class_level or 6
    
    data = await ai_service.AIService.generate_lesson(topic.name, grade)
    topic.description = data["content"]
    db.commit()
    return {"status": "success", "content": topic.description}

@app.get("/games/{topic_id}", response_model=List[schemas.Game])
def get_topic_games(topic_id: int, db: Session = Depends(get_db)):
    return db.query(models.Game).filter(models.Game.topic_id == topic_id).all()

from fastapi import File, UploadFile
import shutil
import uuid

@app.post("/missions/submit/{mission_id}")
async def submit_mission(
    mission_id: int, 
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Check if mission exists
    mission = db.query(models.Mission).filter(models.Mission.id == mission_id).first()
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
        
    # Generate unique filename
    file_ext = file.filename.split(".")[-1]
    filename = f"{uuid.uuid4()}.{file_ext}"
    file_path = os.path.join("uploads", filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Create submission record
    submission = models.MissionSubmission(
        user_id=current_user.id,
        mission_id=mission_id,
        photo_url=f"/uploads/{filename}",
        status="pending"
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)
    
    # 3. Perform AI Verification
    topic = db.query(models.Topic).filter(models.Topic.id == mission.topic_id).first()
    topic_name = topic.name if topic else "General Science"
    
    try:
        verification = await ai_service.AIService.verify_mission_image(
            file_path, 
            mission.title, 
            mission.activity_task, 
            topic_name
        )
        
        # Update submission with AI results
        submission.status = verification.get("verification_status", "rejected")
        submission.feedback = verification.get("feedback_message", "AI analysis completed.")
        submission.detected_object = verification.get("detected_object", "")
        submission.confidence_score = verification.get("confidence_score", "")
        
        db.commit()
        
        # Award points ONLY if approved
        if submission.status == "approved":
            return {
                "status": "approved",
                "points": mission.reward_points,
                "badge": mission.reward_badge,
                "feedback": submission.feedback,
                "detected": submission.detected_object
            }
        else:
            return {
                "status": "rejected",
                "feedback": submission.feedback,
                "detected": submission.detected_object
            }
            
    except Exception as e:
        print(f"AI Verification Failed: {e}")
        # Fallback to pending or manual if AI fails
        return {"status": "error", "feedback": "AI Verification system is temporarily offline. We'll check your photo soon!"}

# --- KNOWLEDGE GRAPH ENDPOINTS ---

@app.post("/knowledge-graph/generate/{topic_id}")
async def generate_topic_graph(topic_id: int, db: Session = Depends(get_db)):
    """Admin/System endpoint to build a concept graph for a topic."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
        
    try:
        graph_data = await ai_service.AIService.generate_knowledge_graph(topic.name, topic.class_level or 6, topic.description or "")
        
        # Clear existing graph for this topic to allow regeneration
        db.query(models.KnowledgeEdge).filter(
            models.KnowledgeEdge.source_id.in_(
                db.query(models.KnowledgeNode.id).filter(models.KnowledgeNode.topic_id == topic_id)
            )
        ).delete(synchronize_session=False)
        db.query(models.KnowledgeNode).filter(models.KnowledgeNode.topic_id == topic_id).delete()
        db.flush()

        # Build Nodes
        node_map = {}
        for n_data in graph_data.get("nodes", []):
            node = models.KnowledgeNode(
                name=n_data.get("name"),
                description=n_data.get("description"),
                topic_id=topic_id
            )
            db.add(node)
            db.flush() # flush to get IDs
            node_map[node.name.lower()] = node.id
            
        # Build Edges
        for e_data in graph_data.get("edges", []):
            source_name = e_data.get("source", "").lower()
            target_name = e_data.get("target", "").lower()
            rel = e_data.get("relationship", "requires")
            
            if source_name in node_map and target_name in node_map:
                edge = models.KnowledgeEdge(
                    source_id=node_map[source_name],
                    target_id=node_map[target_name],
                    relationship_type=rel
                )
                db.add(edge)
                
        db.commit()
        return {"status": "success", "nodes_created": len(node_map), "edges_created": len(graph_data.get("edges", []))}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/knowledge-graph/recommend/{topic_id}", response_model=schemas.GraphRecommendationResponse)
async def get_graph_recommendations(
    topic_id: int, 
    weak_concept: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Provides targeted prerequisite recommendations based on a student's weak concept within a topic."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
        
    if not weak_concept:
        # If no explicit concept provided, we can look for low scores or just default
        weak_concept = "General concepts in " + topic.name
        
    # Retrieve the graph safely
    nodes = db.query(models.KnowledgeNode).filter(models.KnowledgeNode.topic_id == topic_id).all()
    edges = db.query(models.KnowledgeEdge).filter(
        models.KnowledgeEdge.source_id.in_([n.id for n in nodes])
    ).all()
    
    node_dict = {n.id: n.name for n in nodes}
    graph_dict = {
        "nodes": [{"id": n.id, "name": n.name, "description": n.description} for n in nodes],
        "edges": [{"source": node_dict.get(e.source_id), "target": node_dict.get(e.target_id), "relationship": e.relationship_type} for e in edges]
    }
    
    analysis = await ai_service.AIService.analyze_topic_struggle(
        current_user.name, 
        topic.name, 
        current_user.class_level or 6, 
        weak_concept, 
        graph_dict
    )
    
    return analysis

@app.get("/learning-twin/profile", response_model=schemas.AnalyticsResponse)
async def get_learning_twin_profile(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Generates or updates the AI Learning Twin profile for the active student."""
    
    # 1. Gather Historical Data
    recent_scores = db.query(models.Score).filter(models.Score.user_id == current_user.id).order_by(models.Score.timestamp.desc()).limit(15).all()
    recent_missions = db.query(models.MissionSubmission).filter(models.MissionSubmission.user_id == current_user.id).order_by(models.MissionSubmission.timestamp.desc()).limit(10).all()
    
    # Format data for AI
    history_data = {
        "recent_games": [
            {"score": s.score, "game_type": s.game.game_type, "topic": s.game.topic.name} 
            for s in recent_scores if s.game and s.game.topic
        ],
        "recent_missions": [
            {"status": m.status, "detected_object": m.detected_object, "topic": m.mission.topic.name}
            for m in recent_missions if m.mission and m.mission.topic
        ]
    }
    
    # 2. Call AI Service to Analyze Behavior
    grade_level = current_user.class_level or 6
    analysis = await ai_service.AIService.analyze_student_behavior(current_user.name, grade_level, history_data)
    
    profile_data = analysis.get("student_profile", {})
    recommendations = analysis.get("recommendations", [])
    
    # 3. Update Database Model
    profile_db = db.query(models.StudentLearningProfile).filter(models.StudentLearningProfile.student_id == current_user.id).first()
    
    if not profile_db:
        profile_db = models.StudentLearningProfile(
            student_id=current_user.id,
            strong_topics=profile_data.get("strong_topics", []),
            weak_topics=profile_data.get("weak_topics", []),
            learning_style=profile_data.get("learning_style", "Unknown"),
            learning_speed=profile_data.get("learning_speed", "Unknown"),
            recommended_actions=profile_data.get("recommended_actions", [])
        )
        db.add(profile_db)
    else:
        profile_db.strong_topics = profile_data.get("strong_topics", [])
        profile_db.weak_topics = profile_data.get("weak_topics", [])
        profile_db.learning_style = profile_data.get("learning_style", "Unknown")
        profile_db.learning_speed = profile_data.get("learning_speed", "Unknown")
        profile_db.recommended_actions = profile_data.get("recommended_actions", [])
        from datetime import datetime
        profile_db.last_updated = datetime.utcnow()
        
    db.commit()
    db.refresh(profile_db)
    
    # 4. Return formatted response
    return {
        "student_profile": {
            "strong_topics": profile_db.strong_topics,
            "weak_topics": profile_db.weak_topics,
            "learning_style": profile_db.learning_style,
            "learning_speed": profile_db.learning_speed,
            "recommended_actions": profile_db.recommended_actions
        },
        "recommendations": recommendations
    }

@app.get("/missions/{topic_id}", response_model=List[schemas.Mission])
def get_missions(topic_id: int, db: Session = Depends(get_db)):
    return db.query(models.Mission).filter(models.Mission.topic_id == topic_id).all()

@app.get("/games/id/{game_id}", response_model=schemas.Game)
def get_game_by_id(game_id: int, db: Session = Depends(get_db)):
    game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    return game

@app.get("/games/adaptive/{game_id}")
async def get_adaptive_game(game_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """Fetches a game, but with adaptive logic based on user's last performance."""
    game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    
    # Check last score for this user on this game
    last_score = db.query(models.Score).filter(
        models.Score.user_id == current_user.id,
        models.Score.game_id == game_id
    ).order_by(models.Score.timestamp.desc()).first()
    
    # If student got 100%, we should offer a NEW version
    needs_regeneration = last_score and last_score.score >= 100
    
    # Calculate level based on how many times they hit 100%
    perfect_runs = db.query(models.Score).filter(
        models.Score.user_id == current_user.id,
        models.Score.game_id == game_id,
        models.Score.score >= 100
    ).count()
    
    level = min(4, perfect_runs + 1) # Max level 4
    
    return {
        "game": game,
        "last_score": last_score.score if last_score else None,
        "needs_regeneration": needs_regeneration,
        "current_level": level
    }

@app.post("/games/adaptive/generate/{game_id}")
async def generate_adaptive_game_content(game_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """Force generates a new set of adaptive questions for a game based on user's progress."""
    game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")

    topic = db.query(models.Topic).filter(models.Topic.id == game.topic_id).first()
    
    last_score = db.query(models.Score).filter(
        models.Score.user_id == current_user.id,
        models.Score.game_id == game_id
    ).order_by(models.Score.timestamp.desc()).first()
    
    score_val = last_score.score if last_score else 0
    
    perfect_runs = db.query(models.Score).filter(
        models.Score.user_id == current_user.id,
        models.Score.game_id == game_id,
        models.Score.score >= 100
    ).count()
    
    level = min(4, perfect_runs + 1)
    
    # Ask AI for new content
    grade = current_user.class_level or 6
    adaptive_content = await ai_service.AIService.generate_adaptive_game(
        topic.name, game.game_type, score_val, level, grade
    )
    
    # Update AND Save as a NEW specific instance or just update the one they are playing?
    # Requirement says "AI generates new questions" every time after 100%.
    # We'll return it for the UI to use. 
    return {
        "game_type": game.game_type,
        "game_data": adaptive_content,
        "level": level,
        "status": "regenerated"
    }

@app.post("/games/custom/create/{topic_id}")
async def create_custom_game(
    topic_id: int, 
    payload: dict, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    """Allows a student to design their own game using AI."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    student_idea = payload.get("idea")
    if not student_idea:
        raise HTTPException(status_code=400, detail="Please provide a game idea!")
    
    # Generate game using AI
    game_design = await ai_service.AIService.generate_custom_game(
        topic.name, 
        current_user.class_level or 6, 
        student_idea
    )
    
    if "error" in game_design:
        raise HTTPException(status_code=500, detail=game_design["error"])
    
    # Save custom game
    new_game = models.Game(
        topic_id=topic_id,
        creator_id=current_user.id,
        game_type=game_design["game_type"],
        game_data=game_design["game_data"],
        is_custom=True,
        difficulty="medium"
    )
    db.add(new_game)
    db.commit()
    db.refresh(new_game)
    
    return {
        "id": new_game.id,
        "title": game_design.get("game_title", "My Custom Game"),
        "description": game_design.get("description", ""),
        "rules": game_design.get("rules", ""),
        "message": "Your game has been designed and saved! Go ahead and play it."
    }

@app.post("/games/generate/{topic_id}")
async def generate_game(topic_id: int, game_type: str, difficulty: str = "medium", db: Session = Depends(get_db)):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()

@app.post("/admin/upload/textbook")
async def upload_textbook(
    file: UploadFile = File(...), 
    subject_name: str = Form(...),
    grade: int = Form(6),
    db: Session = Depends(get_db)
):
    """Processes a textbook PDF and automatically creates topics and games."""
    try:
        print(f"DEBUG: Starting PDF process for {file.filename}, Subject: {subject_name}")
        
        # 1. Extract Text
        content = await file.read()
        text = pdf_service.PDFService.extract_text_from_pdf(content)
        
        if not text or len(text.strip()) < 100:
            print("ERROR: PDF text extraction failed or text too short.")
            raise HTTPException(status_code=400, detail="Failed to extract sufficient text from PDF. Please ensure the PDF contains readable text.")
            
        print(f"DEBUG: Successfully extracted {len(text)} characters from PDF.")
        
        # 2. Get AI Content
        print("DEBUG: Calling AI to generate chapter content...")
        try:
            data = await ai_service.AIService.generate_chapter_content(text, subject_name, grade)
        except Exception as ai_err:
            print(f"ERROR: AI Generation failed: {ai_err}")
            raise HTTPException(status_code=500, detail=f"AI failure: {str(ai_err)}")
            
        print(f"DEBUG: AI generated content for topic: {data.get('lesson_title')}")
        
        # 3. Save to Database
        # Ensure Subject exists for this grade
        subject = db.query(models.Subject).filter(
            models.Subject.name == subject_name,
            models.Subject.class_level == grade
        ).first()
        if not subject:
            subject = models.Subject(name=subject_name, class_level=grade)
            db.add(subject)
            db.flush()
        
        # Create Topic (Lesson)
        topic = models.Topic(
            name=data["lesson_title"],
            subject_id=subject.id,
            description=data["lesson_detailed_explanation"],
            class_level=grade
        )
        db.add(topic)
        db.flush()
        
        # Create Multiple Games
        game_count = 0
        
        # 1. Quiz
        if data.get("quiz"):
            db.add(models.Game(topic_id=topic.id, game_type="quiz", game_data={"questions": data["quiz"]}))
            game_count += 1
        
        # 2. Matching
        if data.get("matching_game"):
            db.add(models.Game(topic_id=topic.id, game_type="matching", game_data={"pairs": data["matching_game"]}))
            game_count += 1
        
        # 3. Sequence / Puzzle
        if data.get("puzzle_sequence"):
            db.add(models.Game(topic_id=topic.id, game_type="sequence", game_data={"steps": data["puzzle_sequence"]}))
            game_count += 1
        
        # 4. True/False
        if data.get("true_false"):
            db.add(models.Game(topic_id=topic.id, game_type="quiz", game_data={"questions": [
                {"question": item["statement"], "options": ["True", "False"], "answer": "True" if item["answer"] else "False"}
                for item in data["true_false"]
            ]}))
            game_count += 1
        
        # 5. NEW: Generate Real-World Missions (Gamified)
        print(f"DEBUG: Generating gamified missions for {topic.name}...")
        try:
            missions_list = await ai_service.AIService.generate_missions(topic.name, grade)
            for m in missions_list:
                db.add(models.Mission(
                    topic_id=topic.id,
                    title=m.get("mission_title", f"Explore {topic.name}"),
                    description=m.get("mission_description", ""),
                    activity_task=m.get("activity_task", ""),
                    step_by_step_instructions=m.get("step_by_step_instructions", []),
                    photo_upload_requirement=m.get("photo_upload_requirement", ""),
                    observation_question=m.get("observation_question", ""),
                    quiz_question=m.get("quiz_question", ""),
                    reward_points=m.get("reward_points", 50),
                    reward_badge=m.get("reward_badge", "Mission Completed")
                ))
        except Exception as m_err:
            print(f"WARNING: Mission generation failed: {m_err}")
            # Non-critical failure
        
        # 6. NEW: Generate Knowledge Graph
        print(f"DEBUG: Generating Knowledge Graph for {topic.name}...")
        try:
            # Reusing the route logic directly or copying just the core parts
            graph_data = await ai_service.AIService.generate_knowledge_graph(topic.name, grade, text)
            
            node_map = {}
            for n_data in graph_data.get("nodes", []):
                node = models.KnowledgeNode(
                    name=n_data.get("name"),
                    description=n_data.get("description"),
                    topic_id=topic.id
                )
                db.add(node)
                db.flush()
                node_map[node.name.lower()] = node.id
                
            for e_data in graph_data.get("edges", []):
                source_name = e_data.get("source", "").lower()
                target_name = e_data.get("target", "").lower()
                rel = e_data.get("relationship", "requires")
                
                if source_name in node_map and target_name in node_map:
                    edge = models.KnowledgeEdge(
                        source_id=node_map[source_name],
                        target_id=node_map[target_name],
                        relationship_type=rel
                    )
                    db.add(edge)
            print(f"DEBUG: Successfully mapped {len(node_map)} knowledge nodes.")
        except Exception as kg_err:
            print(f"WARNING: Knowledge Graph generation failed: {kg_err}")
            
        db.commit()
        db.refresh(topic)
        
        print(f"DEBUG: Successfully created Topic ID {topic.id} and {game_count} games.")
        
        return {
            "status": "success",
            "topic_id": topic.id,
            "title": topic.name,
            "message": f"Successfully generated lesson and {game_count} games for {topic.name}"
        }
    except HTTPException as he:
        # Re-raise HTTP exceptions to maintain status codes
        raise he
    except Exception as e:
        import traceback
        print(f"CRITICAL ERROR: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")

# --- PROGRESS & SCORES ---

@app.post("/scores", response_model=schemas.Score)
def save_score(score: schemas.ScoreCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    new_score = models.Score(
        user_id=current_user.id,
        game_id=score.game_id,
        score=score.score,
        feedback=score.feedback
    )
    db.add(new_score)
    db.commit()
    db.refresh(new_score)
    return new_score

@app.get("/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    from sqlalchemy import func
    
    # Game scores
    score_results = db.query(
        models.User.id,
        models.User.name,
        func.sum(models.Score.score).label("total_score")
    ).join(models.Score).group_by(models.User.id).all()
    
    # Mission points
    mission_results = db.query(
        models.User.id,
        func.sum(models.Mission.reward_points).label("total_mission_points")
    ).join(models.MissionSubmission, models.User.id == models.MissionSubmission.user_id)\
     .join(models.Mission, models.MissionSubmission.mission_id == models.Mission.id)\
     .group_by(models.User.id).all()
    
    # NEW: Get all users with battle_xp
    user_results = db.query(models.User.id, models.User.name, models.User.battle_xp).all()
    
    leaderboard_map = {u.id: {"name": u.name, "score": float(u.battle_xp or 0)} for u in user_results}
    
    for uid, name, score in score_results:
        if uid in leaderboard_map:
            leaderboard_map[uid]["score"] += float(score)
        else:
            leaderboard_map[uid] = {"name": name, "score": float(score)}
        
    for uid, m_points in mission_results:
        if uid in leaderboard_map:
            leaderboard_map[uid]["score"] += float(m_points)
            
    # Process into list
    leaderboard_entries = list(leaderboard_map.values())
    sorted_leaderboard = sorted(leaderboard_entries, key=lambda x: x["score"], reverse=True)[:10]
    return sorted_leaderboard

@app.get("/user/progress")
def get_user_progress(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    scores = db.query(models.Score).filter(models.Score.user_id == current_user.id).all()
    submissions = db.query(models.MissionSubmission).filter(models.MissionSubmission.user_id == current_user.id).all()
    
    total_games = len(scores)
    avg_score = sum([s.score for s in scores]) / total_games if total_games > 0 else 0
    total_game_score = sum([s.score for s in scores])
    
    mission_points = 0
    badges = []
    for sub in submissions:
        mission = db.query(models.Mission).filter(models.Mission.id == sub.mission_id).first()
        if mission:
            mission_points += int(mission.reward_points) if mission.reward_points else 0
            if mission.reward_badge:
                badges.append(str(mission.reward_badge))
    
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "class_level": current_user.class_level,
        "games_played": total_games,
        "missions_completed": len(submissions),
        "average_score": avg_score,
        "mission_points": mission_points,
        "battle_xp": current_user.battle_xp,
        "win_streak": current_user.win_streak,
        "total_score": total_game_score + mission_points + (current_user.battle_xp or 0),
        "badges": list(set(badges)),
        "recent_scores": [schemas.Score.model_validate(s) for s in scores[-5:]]
    }

# --- MULTIPLAYER BATTLE ROUTES ---

@app.get("/battles/match/{topic_id}")
async def match_battle(topic_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """Finds or creates a battle session for a topic."""
    print(f"DEBUG: User {current_user.id} ({current_user.name}) polling for topic {topic_id}")
    
    # Check if user was already matched by someone else
    if current_user.id in matched_players:
        battle_id = matched_players[current_user.id]
        
        if battle_id == -1:
            print(f"DEBUG: User {current_user.id} is currently being matched (pairing in progress)")
            return {"status": "waiting", "message": "Opponent found! Setting up the battle arena..."}
        
        # Actual battle_id found!
        matched_players.pop(current_user.id)
        
        # Find opponent id for response
        battle = db.query(models.BattleSession).filter(models.BattleSession.id == battle_id).first()
        opponent_id = 0
        if battle:
            for p in battle.players:
                if p.user_id != current_user.id:
                    opponent_id = p.user_id
                    break
        print(f"DEBUG: User {current_user.id} retrieved matched battle {battle_id}")
        return {"status": "matched", "battle_id": battle_id, "opponent_id": opponent_id}

    if topic_id not in matching_queues:
        matching_queues[topic_id] = []
    
    # Remove self if already there (refreshing)
    if current_user.id in matching_queues[topic_id]:
        matching_queues[topic_id].remove(current_user.id)
        
    if not matching_queues[topic_id]:
        # I am the first one, join the queue
        matching_queues[topic_id].append(current_user.id)
        return {"status": "waiting", "message": "Searching for an opponent..."}
    else:
        # Check if I'm already in the queue (prevent self-match)
        if matching_queues[topic_id][0] == current_user.id:
            return {"status": "waiting", "message": "Searching for an opponent..."}
            
        # We found a match!
        opponent_id = matching_queues[topic_id].pop(0)
        print(f"DEBUG: Match found! User {current_user.id} matching with User {opponent_id} for topic {topic_id}")
        
        # IMMEDIATELY mark both as being matched to prevent re-join
        matched_players[current_user.id] = -1
        matched_players[opponent_id] = -1
        
        topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
        if not topic:
             matched_players.pop(current_user.id, None)
             matched_players.pop(opponent_id, None)
             return {"status": "error", "message": "Topic not found"}

        grade = current_user.class_level or 6
        
        # Generate shared questions
        print(f"DEBUG: Generating AI questions for battle Grade {grade}, Topic {topic.name}...")
        try:
            questions = await ai_service.AIService.generate_battle_questions(topic.name, grade)
        except Exception as e:
            print(f"ERROR: AI Generation failed: {e}")
            matched_players.pop(current_user.id, None)
            matched_players.pop(opponent_id, None)
            return {"status": "error", "message": "AI generation failed. Retrying..."}
        
        battle = models.BattleSession(
            topic_id=topic_id,
            status="waiting",
            questions=questions
        )
        db.add(battle)
        db.commit()
        db.refresh(battle)
        
        # Add players
        p1 = models.BattlePlayer(battle_id=battle.id, user_id=current_user.id)
        p2 = models.BattlePlayer(battle_id=battle.id, user_id=opponent_id)
        db.add_all([p1, p2])
        db.commit()
        
        # Now update the trackers with actual battle ID
        matched_players[current_user.id] = battle.id
        matched_players[opponent_id] = battle.id
        
        print(f"DEBUG: Battle arena ready! ID: {battle.id}")
        
        # Pop current user's ID so this request can return it
        matched_players.pop(current_user.id)
        
        return {"status": "matched", "battle_id": battle.id, "opponent_id": opponent_id}

@app.websocket("/ws/battle/{battle_id}")
async def battle_socket(websocket: WebSocket, battle_id: int, token: str):
    # Verify token manually for WS
    db = database.SessionLocal()
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        user = db.query(models.User).filter(models.User.email == email).first()
        if not user:
            print(f"DEBUG: WS Connection rejected - User not found for email {email}")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        await battle_manager.connect(battle_id, user.id, websocket)
        
        # Check if both players are connected
        battle = db.query(models.BattleSession).filter(models.BattleSession.id == battle_id).first()
        if not battle:
            await websocket.close()
            return
            
        if battle_id in battle_manager.active_connections and len(battle_manager.active_connections[battle_id]) == 2:
            # Both connected, start!
            battle.status = "active"
            battle.started_at = datetime.utcnow()
            db.commit()
            await battle_manager.broadcast_to_battle(battle_id, {
                "type": "battle_start",
                "questions": battle.questions
            })
            
        # Keep connection open
        while True:
            data = await websocket.receive_json()
            if data["type"] == "score_update":
                # Update current score in DB
                player = db.query(models.BattlePlayer).filter(
                    models.BattlePlayer.battle_id == battle_id,
                    models.BattlePlayer.user_id == user.id
                ).first()
                if player:
                    player.current_score = data["score"]
                    player.last_answered_at = datetime.utcnow()
                    db.commit()
                    
                    # Broadcast update to all
                    await battle_manager.broadcast_to_battle(battle_id, {
                        "type": "opponent_progress",
                        "user_id": user.id,
                        "score": data["score"]
                    })
            
            elif data["type"] == "battle_finish":
                # Check if already finished to prevent duplicates
                existing_score = db.query(models.BattleScore).filter(
                    models.BattleScore.battle_id == battle_id,
                    models.BattleScore.user_id == user.id
                ).first()
                if existing_score:
                    continue

                # Save final score
                player = db.query(models.BattlePlayer).filter(
                    models.BattlePlayer.battle_id == battle_id,
                    models.BattlePlayer.user_id == user.id
                ).first()
                
                # Calculate avg response time
                finished_at = datetime.utcnow()
                total_time = (finished_at - battle.started_at).total_seconds()
                
                xp_val = int(data["score"] * 5)
                b_score = models.BattleScore(
                    battle_id=battle_id,
                    user_id=user.id,
                    total_score=data["score"],
                    average_response_time=total_time / 10, # assume 10 questions
                    xp_earned=xp_val,
                    is_winner=False 
                )
                db.add(b_score)
                db.commit()
                
                # Check if both players finished
                finished_players = db.query(models.BattleScore).filter(models.BattleScore.battle_id == battle_id).all()
                if len(finished_players) >= 2:
                    # Determine winner
                    p1, p2 = finished_players[0], finished_players[1]
                    # Winner = more score, or same score + faster time
                    winner_score_entry = p1 if (p1.total_score > p2.total_score or (p1.total_score == p2.total_score and p1.average_response_time < p2.average_response_time)) else p2
                    
                    p1.is_winner = (p1 == winner_score_entry)
                    p2.is_winner = (p2 == winner_score_entry)
                    
                    battle.status = "completed"
                    battle.winner_id = winner_score_entry.user_id
                    
                    # Update global user stats
                    for s in finished_players:
                        u_profile = db.query(models.User).filter(models.User.id == s.user_id).first()
                        if u_profile:
                            u_profile.battle_xp += s.xp_earned
                            if s.is_winner:
                                u_profile.battle_xp += 50 # Win bonus
                                u_profile.win_streak += 1
                            else:
                                u_profile.win_streak = 0
                    
                    db.commit()
                    
                    await battle_manager.broadcast_to_battle(battle_id, {
                        "type": "battle_summary",
                        "winner_id": winner_score_entry.user_id,
                        "p1_stats": {"user_id": p1.user_id, "score": p1.total_score, "time": p1.average_response_time, "xp": p1.xp_earned},
                        "p2_stats": {"user_id": p2.user_id, "score": p2.total_score, "time": p2.average_response_time, "xp": p2.xp_earned}
                    })

    except WebSocketDisconnect:
        battle_manager.disconnect(battle_id, user.id)
    except Exception as e:
        print(f"Battle WS Error: {e}")
        battle_manager.disconnect(battle_id, user.id)

import hashlib
import uuid
import os
from offline_engine import generate_offline_games

# Simple in-memory cache for diagram games (image_hash -> game_data)
diagram_game_cache = {}

@app.post("/generate-diagram-games", response_model=schemas.DiagramGame)
async def generate_diagram_games(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Analyzes an uploaded diagram using offline OCR and OpenCV and generates educational games.
    Results are cached based on image hash to optimize performance.
    """
    try:
        content = await file.read()
        
        # Calculate image hash for caching
        image_hash = hashlib.md5(content).hexdigest()
        
        if image_hash in diagram_game_cache:
            print(f"DEBUG: Returning cached diagram games for hash {image_hash}")
            cached_data = diagram_game_cache[image_hash]
        else:
            # Not in cache, perform offline processing
            file_extension = file.filename.split('.')[-1]
            temp_filename = f"temp_diag_{uuid.uuid4()}.{file_extension}"
            temp_filepath = os.path.join("uploads", temp_filename)
            
            with open(temp_filepath, "wb") as f:
                f.write(content)
                
            print(f"DEBUG: Saved diagram for offline analysis to {temp_filepath}")
            
            # Use offline engine instead of AI
            game_data = generate_offline_games(temp_filepath, getattr(file, "filename", "Detected Diagram"))
            
            # Store the URL in the game data for caching and retrieval
            game_data["diagram_url"] = f"/uploads/{temp_filename}"
            
            if "error" in game_data:
                 print(f"DEBUG: Offline extraction failed: {game_data['error']}")
                 raise HTTPException(status_code=400, detail=game_data["error"])
                 
            # Store in cache
            diagram_game_cache[image_hash] = game_data
            cached_data = game_data

        # Store in database
        db_game = models.DiagramGame(
            student_id=current_user.id,
            diagram_title=cached_data.get("diagram_title", "Unknown Diagram"),
            diagram_url=cached_data.get("diagram_url", ""),
            clean_diagram_url=cached_data.get("clean_diagram_url", ""),
            diagram_labels=cached_data.get("diagram_labels", []),
            game_data=cached_data.get("generated_games", [])
        )
        db.add(db_game)
        db.commit()
        db.refresh(db_game)
        
        return db_game

    except HTTPException as he:
        raise he
    except Exception as e:
        print(f"Endpoint Error: {e}")
        return JSONResponse(status_code=500, content={"error": "An internal error occurred during processing."})

@app.get("/diagram-games", response_model=List[schemas.DiagramGame])
async def get_diagram_games(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get all diagram games for the current student."""
    return db.query(models.DiagramGame).filter(models.DiagramGame.student_id == current_user.id).all()

@app.post("/ask-ai-teacher", response_model=schemas.VirtualClassroomResponse)
async def ask_ai_teacher(
    query: schemas.VirtualClassroomQuery,
    current_user: models.User = Depends(get_current_user)
):
    """Students can ask the AI teacher questions anytime during the virtual classroom."""
    try:
        chat_prompt = f"""
        You are a friendly and expert AI teacher for a {query.grade} student.
        The current lesson topic is {query.topic}.
        The student asks: "{query.student_question}"
        Provide a clear, engaging, and age-appropriate explanation.
        Keep it concise (2-3 sentences).
        """
        
        # Use existing AI service (ai_service.py)
        # Note: Depending on which service is active (Groq/Gemini/Ollama)
        from ai_service import get_chat_response
        teacher_reply = await get_chat_response(chat_prompt)
        
        return {"teacher_reply": teacher_reply}
    except Exception as e:
        print(f"Teacher Error: {e}")
        return {"teacher_reply": "I'm sorry, I couldn't quite hear that. Could you ask again?"}

@app.post("/virtual-classroom/session", response_model=schemas.VirtualClassroomSession)
async def create_classroom_session(
    session_data: schemas.VirtualClassroomSessionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Record the start of a new virtual classroom session."""
    db_session = models.VirtualClassroomSession(
        student_id=current_user.id,
        lesson_topic=session_data.lesson_topic
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session

@app.get("/virtual-classroom/lesson/{topic_id}")
async def get_classroom_lesson(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Fetches a lesson and converts it into teacher dialogue script."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    # Generate dialogue from lesson content
    dialogue = await ai_service.AIService.generate_lesson_dialogue(
        topic.name,
        topic.description,
        current_user.class_level or 6
    )
    
    return {
        "lesson_title": topic.name,
        "dialogue": dialogue
    }

@app.get("/diagram-games/{game_id}", response_model=schemas.DiagramGame)
async def get_diagram_game_by_id(
    game_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get a specific diagram game."""
    game = db.query(models.DiagramGame).filter(
        models.DiagramGame.id == game_id,
        models.DiagramGame.student_id == current_user.id
    ).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    return game

@app.post("/diagram-games/complete")
async def complete_diagram_game(
    game_type: str = Form(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Award XP for diagram game completion based on formal spec."""
    xp_rewards = {
        "labeling": 30,
        "drag_drop_sequence": 40,
        "puzzle": 50
    }
    
    earned_xp = xp_rewards.get(game_type, 20) # Default 20 if type missing
    current_user.battle_xp += earned_xp
    db.commit()
    
    return {"message": f"Successfully earned {earned_xp} XP!", "total_xp": current_user.battle_xp}

@app.get("/battles/leaderboard", response_model=List[schemas.BattleLeaderboardEntry])
def get_battle_leaderboard(db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.battle_xp.desc()).limit(10).all()
    return [
        schemas.BattleLeaderboardEntry(
            user_id=u.id, 
            name=u.name, 
            battle_xp=u.battle_xp, 
            win_streak=u.win_streak
        ) for u in users
    ]

@app.post("/tutor/ask", response_model=schemas.VoiceTutorResponse)
async def ask_tutor(request: schemas.VoiceTutorRequest, current_user: models.User = Depends(get_current_user)):
    """Handles conversational questions for the Voice Tutor."""
    grade = current_user.class_level or 6
    response = await ai_service.AIService.get_tutor_response(
        request.student_question, 
        request.history,
        grade=grade
    )
    return response

@app.post("/diagram/upload", response_model=schemas.Diagram)
async def upload_diagram(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """Uploads a diagram image and creates a Diagram record."""
    file_path = f"uploads/diagrams/{current_user.id}_{int(datetime.utcnow().timestamp())}_{file.filename}"
    os.makedirs(os.path.dirname(file_path), exist_ok=True)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    new_diagram = models.Diagram(
        user_id=current_user.id,
        image_url=file_path,
        labels=[],
        generated_games=[]
    )
    db.add(new_diagram)
    db.commit()
    db.refresh(new_diagram)
    return new_diagram

@app.post("/diagram/analyze/{diagram_id}", response_model=schemas.Diagram)
async def analyze_diagram(diagram_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """Extracts labels from a diagram using AI Vision."""
    diagram = db.query(models.Diagram).filter(models.Diagram.id == diagram_id, models.Diagram.user_id == current_user.id).first()
    if not diagram:
        raise HTTPException(status_code=404, detail="Diagram not found")
        
    analysis = await ai_service.AIService.analyze_diagram(diagram.image_url)
    if "error" in analysis:
        raise HTTPException(status_code=500, detail=analysis["error"])
        
    diagram.labels = analysis.get("labels", [])
    db.commit()
    db.refresh(diagram)
    return diagram

@app.post("/diagram/generate-games/{diagram_id}", response_model=schemas.Diagram)
async def generate_games_from_diagram(
    diagram_id: int, 
    request: schemas.DiagramGenerateRequest,
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    """Generates interactive games from reviewed labels."""
    diagram = db.query(models.Diagram).filter(models.Diagram.id == diagram_id, models.Diagram.user_id == current_user.id).first()
    if not diagram:
        raise HTTPException(status_code=404, detail="Diagram not found")
        
    # Use labels from request if provided, otherwise fallback to existing DB labels or AI analysis
    labels = request.labels if request.labels is not None else diagram.labels
    
    if not labels:
        analysis = await ai_service.AIService.analyze_diagram(diagram.image_url)
        labels = analysis.get("labels", [])
        diagram.labels = labels

    games = await ai_service.AIService.generate_diagram_games("Diagram", labels)
    diagram.generated_games = games
    
    db.commit()
    db.refresh(diagram)
    return diagram

@app.get("/diagram/game/{diagram_id}/{game_index}")
async def get_diagram_game(diagram_id: int, game_index: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """Fetches a specific generated game from a diagram."""
    diagram = db.query(models.Diagram).filter(models.Diagram.id == diagram_id, models.Diagram.user_id == current_user.id).first()
    if not diagram or game_index >= len(diagram.generated_games):
        raise HTTPException(status_code=404, detail="Game not found")
    
    return {
        "id": f"diag_{diagram_id}_{game_index}",
        "topic": "Diagram Analysis",
        "game_type": diagram.generated_games[game_index]["type"],
        "game_data": diagram.generated_games[game_index]["data"]
    }

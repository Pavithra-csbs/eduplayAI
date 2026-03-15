from pydantic import BaseModel, EmailStr
from typing import List, Optional, Any, Dict
from datetime import datetime

# User Schemas
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str = "student"
    class_level: Optional[int] = None

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    win_streak: int = 0
    battle_xp: int = 0
    class Config:
        from_attributes = True

# Battle Schemas
class BattleQuestion(BaseModel):
    question: str
    options: List[str]
    answer: str

class BattlePlayerBase(BaseModel):
    user_id: int
    is_ready: bool = False
    current_score: float = 0.0

class BattlePlayer(BattlePlayerBase):
    id: int
    user_id: int
    class Config:
        from_attributes = True

class BattleSessionBase(BaseModel):
    topic_id: int
    status: str = "waiting"

class BattleSession(BattleSessionBase):
    id: int
    questions: List[BattleQuestion] = []
    created_at: datetime
    started_at: Optional[datetime] = None
    winner_id: Optional[int] = None
    players: List[BattlePlayer] = []
    class Config:
        from_attributes = True

class BattleScoreBase(BaseModel):
    battle_id: int
    total_score: float
    average_response_time: float
    xp_earned: int
    is_winner: bool

class BattleScore(BattleScoreBase):
    id: int
    user_id: int
    class Config:
        from_attributes = True

class BattleLeaderboardEntry(BaseModel):
    user_id: int
    name: str
    battle_xp: int
    win_streak: int

# Tutor Schemas
class VoiceTutorRequest(BaseModel):
    student_question: str
    history: List[Dict[str, str]] = []

class VoiceTutorResponse(BaseModel):
    student_question: str
    ai_response: str
    follow_up_question: str

# Diagram Schemas
class DiagramBase(BaseModel):
    image_url: str

class DiagramCreate(DiagramBase):
    user_id: int

class Diagram(DiagramBase):
    id: int
    user_id: int
    labels: List[str] = []
    generated_games: List[Dict[str, Any]] = []
    timestamp: datetime
    class Config:
        from_attributes = True

class DiagramGenerateRequest(BaseModel):
    labels: Optional[List[str]] = None

# Formal Diagram Game Schemas
class DiagramGameBase(BaseModel):
    diagram_title: str
    diagram_url: str
    clean_diagram_url: Optional[str] = None
    diagram_labels: List[str]
    game_data: List[Dict[str, Any]]

class DiagramGameCreate(DiagramGameBase):
    pass

class DiagramGame(DiagramGameBase):
    id: int
    student_id: int
    created_at: datetime
    class Config:
        from_attributes = True

# Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class QuizUpdate(BaseModel):
    score: int
    total_questions: int

class VirtualClassroomQuery(BaseModel):
    student_question: str
    topic: str
    grade: str

class VirtualClassroomResponse(BaseModel):
    teacher_reply: str

class VirtualClassroomSessionCreate(BaseModel):
    lesson_topic: str

class VirtualClassroomSession(BaseModel):
    id: int
    student_id: int
    lesson_topic: str
    questions_asked: int
    games_completed: int
    session_time: int
    created_at: datetime
    class_level: Optional[int] = None

    class Config:
        from_attributes = True

# Subject/Topic Schemas
class TopicBase(BaseModel):
    name: str
    subject_id: int
    class_level: Optional[int] = None

class TopicCreate(TopicBase):
    pass

class Topic(TopicBase):
    id: int
    description: Optional[str] = None
    class Config:
        from_attributes = True

class SubjectBase(BaseModel):
    name: str
    class_level: Optional[int] = None

class SubjectCreate(SubjectBase):
    pass

class Subject(SubjectBase):
    id: int
    topics: List[Topic] = []
    class Config:
        from_attributes = True

# Game Schemas
class GameBase(BaseModel):
    topic_id: int
    game_type: str
    game_data: Any
    difficulty: str = "medium"
    is_custom: bool = False
    creator_id: Optional[int] = None

class GameCreate(GameBase):
    pass

class Game(GameBase):
    id: int
    class Config:
        from_attributes = True

# Score Schemas
class ScoreBase(BaseModel):
    game_id: int
    score: float
    feedback: Optional[str] = None

class ScoreCreate(ScoreBase):
    pass

class Score(ScoreBase):
    id: int
    user_id: int
    timestamp: datetime
    class Config:
        from_attributes = True

# Mission Schemas
class MissionBase(BaseModel):
    topic_id: int
    title: str
    description: Optional[str] = None
    activity_task: Optional[str] = None
    instructions: Optional[str] = None
    step_by_step_instructions: Optional[List[str]] = None
    photo_upload_requirement: Optional[str] = None
    observation_question: str
    quiz_question: str
    reward_points: int = 50
    reward_badge: Optional[str] = None

class Mission(MissionBase):
    id: int
    class Config:
        from_attributes = True

class MissionSubmissionBase(BaseModel):
    mission_id: int
    photo_url: str

class MissionSubmission(MissionSubmissionBase):
    id: int
    user_id: int
    status: str
    feedback: Optional[str] = None
    detected_object: Optional[str] = None
    confidence_score: Optional[str] = None
    timestamp: datetime
    class Config:
        from_attributes = True

# AI Learning Twin Schemas
class StudentLearningProfileBase(BaseModel):
    strong_topics: List[str] = []
    weak_topics: List[str] = []
    learning_style: Optional[str] = None
    learning_speed: Optional[str] = None
    recommended_actions: List[str] = []

class StudentLearningProfileCreate(StudentLearningProfileBase):
    pass

class StudentLearningProfile(StudentLearningProfileBase):
    id: int
    student_id: int
    last_updated: datetime
    class Config:
        from_attributes = True

class AnalyticsResponse(BaseModel):
    student_profile: StudentLearningProfileBase
    recommendations: List[str]

# Knowledge Graph Schemas
class KnowledgeNodeBase(BaseModel):
    name: str
    description: Optional[str] = None

class KnowledgeNodeCreate(KnowledgeNodeBase):
    topic_id: int

class KnowledgeNode(KnowledgeNodeBase):
    id: int
    topic_id: int
    class Config:
        from_attributes = True

class KnowledgeEdgeBase(BaseModel):
    source_id: int
    target_id: int
    relationship_type: str

class KnowledgeEdgeCreate(KnowledgeEdgeBase):
    pass

class KnowledgeEdge(KnowledgeEdgeBase):
    id: int
    class Config:
        from_attributes = True

class GraphRecommendationResponse(BaseModel):
    concept_graph: Dict[str, Any]
    prerequisite_topics: List[str]
    recommended_revision: List[str]


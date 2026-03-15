from sqlalchemy import Column, Integer, String, ForeignKey, JSON, DateTime, Float, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String, default="student") # student, teacher, parent
    class_level = Column(Integer, default=10) # Added for grade-specific content
    win_streak = Column(Integer, default=0)
    battle_xp = Column(Integer, default=0)
    
    scores = relationship("Score", back_populates="user")
    battle_participations = relationship("BattlePlayer", back_populates="user")

class Subject(Base):
    __tablename__ = "subjects"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    class_level = Column(Integer, nullable=True) # e.g., 6, 7, 8
    
    topics = relationship("Topic", back_populates="subject")

class Topic(Base):
    __tablename__ = "topics"
    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"))
    name = Column(String)
    description = Column(String, nullable=True) # AI generated lesson
    class_level = Column(Integer, nullable=True)
    
    subject = relationship("Subject", back_populates="topics")
    games = relationship("Game", back_populates="topic")
    missions = relationship("Mission", back_populates="topic")

class Game(Base):
    __tablename__ = "games"
    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"))
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    game_type = Column(String) # quiz, puzzle, drag_drop, memory_match, fill_blank
    game_data = Column(JSON) # The AI generated game content structure
    difficulty = Column(String, default="medium") # easy, medium, hard
    is_custom = Column(Boolean, default=False)
    
    topic = relationship("Topic", back_populates="games")
    scores = relationship("Score", back_populates="game")
    creator = relationship("User")

class Mission(Base):
    __tablename__ = "missions"
    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"))
    title = Column(String)
    description = Column(String)
    activity_task = Column(String)
    instructions = Column(String) # For original simple instructions
    step_by_step_instructions = Column(JSON) # Structured list
    photo_upload_requirement = Column(String)
    observation_question = Column(String)
    quiz_question = Column(String)
    reward_points = Column(Integer, default=50)
    reward_badge = Column(String)
    
    topic = relationship("Topic", back_populates="missions")
    submissions = relationship("MissionSubmission", back_populates="mission")

class MissionSubmission(Base):
    __tablename__ = "mission_submissions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    mission_id = Column(Integer, ForeignKey("missions.id"))
    photo_url = Column(String)
    status = Column(String, default="pending") # pending, approved, rejected
    feedback = Column(String, nullable=True)
    detected_object = Column(String, nullable=True)
    confidence_score = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User")
    mission = relationship("Mission", back_populates="submissions")

class Score(Base):
    __tablename__ = "scores"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    game_id = Column(Integer, ForeignKey("games.id"))
    score = Column(Float)
    timestamp = Column(DateTime, default=datetime.utcnow)
    feedback = Column(String, nullable=True)
    
    user = relationship("User", back_populates="scores")
    game = relationship("Game", back_populates="scores")

class StudentLearningProfile(Base):
    __tablename__ = "student_learning_profiles"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), unique=True)
    strong_topics = Column(JSON, default=[])      # e.g., ["Plants", "Water Cycle"]
    weak_topics = Column(JSON, default=[])        # e.g., ["Electricity", "Circuits"]
    learning_style = Column(String, nullable=True)  # e.g., "Visual", "Kinesthetic"
    learning_speed = Column(String, nullable=True)  # e.g., "Medium", "Fast"
    recommended_actions = Column(JSON, default=[])  # Detailed recommendations
    last_updated = Column(DateTime, default=datetime.utcnow)
    
    student = relationship("User")

# Knowledge Graph Models
class KnowledgeNode(Base):
    __tablename__ = "knowledge_nodes"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"))
    description = Column(String, nullable=True)

    topic = relationship("Topic")
    # Relationships for edges (optional but useful for querying)
    outgoing_edges = relationship("KnowledgeEdge", foreign_keys="[KnowledgeEdge.source_id]", back_populates="source")
    incoming_edges = relationship("KnowledgeEdge", foreign_keys="[KnowledgeEdge.target_id]", back_populates="target")

class KnowledgeEdge(Base):
    __tablename__ = "knowledge_edges"
    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("knowledge_nodes.id"))
    target_id = Column(Integer, ForeignKey("knowledge_nodes.id"))
    relationship_type = Column(String) # e.g., 'requires', 'related_to'

    source = relationship("KnowledgeNode", foreign_keys=[source_id], back_populates="outgoing_edges")
    target = relationship("KnowledgeNode", foreign_keys=[target_id], back_populates="incoming_edges")

class StudentConceptProgress(Base):
    __tablename__ = "student_concept_progress"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    node_id = Column(Integer, ForeignKey("knowledge_nodes.id"))
    mastery_level = Column(Float, default=0.0) # 0.0 to 1.0
    last_updated = Column(DateTime, default=datetime.utcnow)

    student = relationship("User")
    node = relationship("KnowledgeNode")

# Multiplayer Battle Models
class BattleSession(Base):
    __tablename__ = "battle_sessions"
    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"))
    status = Column(String, default="waiting") # waiting, active, completed
    questions = Column(JSON) # Shared AI generated questions
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime, nullable=True)
    winner_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    topic = relationship("Topic")
    players = relationship("BattlePlayer", back_populates="battle")
    winner = relationship("User")

class BattlePlayer(Base):
    __tablename__ = "battle_players"
    id = Column(Integer, primary_key=True, index=True)
    battle_id = Column(Integer, ForeignKey("battle_sessions.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    is_ready = Column(Boolean, default=False)
    current_score = Column(Float, default=0.0)
    last_answered_at = Column(DateTime, nullable=True)

    battle = relationship("BattleSession", back_populates="players")
    user = relationship("User", back_populates="battle_participations")

class BattleScore(Base):
    __tablename__ = "battle_scores"
    id = Column(Integer, primary_key=True, index=True)
    battle_id = Column(Integer, ForeignKey("battle_sessions.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    total_score = Column(Float)
    average_response_time = Column(Float) # in seconds
    xp_earned = Column(Integer)
    is_winner = Column(Boolean)

    battle = relationship("BattleSession")
    user = relationship("User")

class Diagram(Base):
    __tablename__ = "diagrams"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    image_url = Column(String)
    labels = Column(JSON) # List of identified labels/concepts
    generated_games = Column(JSON) # List of generated game configurations
    timestamp = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")

class DiagramGame(Base):
    __tablename__ = "diagram_games"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    diagram_title = Column(String)
    diagram_url = Column(String) # Path to the uploaded diagram
    clean_diagram_url = Column(String) # Path to the label-removed diagram
    diagram_labels = Column(JSON) # List of extracted labels
    game_data = Column(JSON) # The three types of games
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("User")

class VirtualClassroomSession(Base):
    __tablename__ = "virtual_classroom_sessions"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    lesson_topic = Column(String)
    questions_asked = Column(Integer, default=0)
    games_completed = Column(Integer, default=0)
    session_time = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("User")

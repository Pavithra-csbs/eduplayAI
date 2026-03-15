import os
import json
import httpx
from typing import List, Dict, Any
from dotenv import load_dotenv
import asyncio
import google.generativeai as genai

load_dotenv(override=True)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

AI_PROVIDER = os.getenv("AI_PROVIDER", "gemini") # groq, openai, gemini

def _is_placeholder_key(key: str) -> bool:
    """Checks if an API key is a placeholder or effectively empty."""
    if not key: return True
    k = key.lower()
    return "your_" in k or "key_here" in k or len(key) < 10

async def get_chat_response(prompt: str) -> str:
    """Helper for legacy/direct chat calls, uses resilient AIService."""
    return await AIService.generate_content(prompt)

class AIService:
    @staticmethod
    async def generate_content(prompt: str, system_prompt: str = "You are an educational assistant.", is_json: bool = False) -> str:
        """Calls AI with automatic fallback across providers if one hits rate limits or fails."""
        # Define priority order
        providers = [AI_PROVIDER, "gemini", "groq", "openai"]
        # Remove duplicates while preserving order
        unique_providers = []
        for p in providers:
            if p and p not in unique_providers:
                unique_providers.append(p)

        last_error = None
        for provider in unique_providers:
            try:
                if provider == "gemini":
                    if _is_placeholder_key(GEMINI_API_KEY or ""): continue
                    print(f"DEBUG: Attempting AI generation with Gemini...")
                    return await AIService._call_gemini(prompt, system_prompt, is_json)
                elif provider == "groq":
                    if _is_placeholder_key(GROQ_API_KEY or ""): continue
                    print(f"DEBUG: Attempting AI generation with Groq...")
                    return await AIService._call_groq(prompt, system_prompt, is_json)
                elif provider == "openai":
                    if _is_placeholder_key(OPENAI_API_KEY or ""): continue
                    print(f"DEBUG: Attempting AI generation with OpenAI...")
                    return await AIService._call_openai(prompt, system_prompt, is_json=is_json)
            except Exception as e:
                last_error = e
                err_msg = str(e)
                if "429" in err_msg or "rate" in err_msg.lower() or "limit" in err_msg.lower():
                    print(f"DEBUG: {provider} rate limited (429). Trying next provider...")
                else:
                    print(f"DEBUG: {provider} failed with error: {e}. Trying next provider...")
                continue

        if last_error:
            raise last_error
        raise ValueError("No AI providers available or all failed.")

    @staticmethod
    async def _call_gemini(prompt: str, system_prompt: str, is_json: bool = False) -> str:
        model = genai.GenerativeModel('gemini-2.0-flash')
        full_prompt = f"{system_prompt}\n\n{prompt}"
        
        config = genai.types.GenerationConfig(
            response_mime_type="application/json"
        ) if is_json else None
        
        response = await asyncio.to_thread(
            model.generate_content,
            full_prompt,
            generation_config=config
        )
        return response.text

    @staticmethod
    async def _call_groq(prompt: str, system_prompt: str, is_json: bool = False) -> str:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }
        data: Dict[str, Any] = {
            "model": "llama-3.3-70b-versatile",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.5
        }
        if is_json:
            data["response_format"] = {"type": "json_object"}
            
        async with httpx.AsyncClient() as client:
            response = await client.post(url, headers=headers, json=data, timeout=60.0)
            response.raise_for_status()
            result = response.json()
            return str(result["choices"][0]["message"]["content"])
        return "" # Fallback for linter

    @staticmethod
    async def _call_openai(prompt: str, system_prompt: str, is_json: bool = False) -> str:
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json"
        }
        data: Dict[str, Any] = {
            "model": "gpt-4o",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.5
        }
        if is_json:
            data["response_format"] = {"type": "json_object"}

        async with httpx.AsyncClient() as client:
            response = await client.post(url, headers=headers, json=data, timeout=60.0)
            response.raise_for_status()
            result = response.json()
            return str(result["choices"][0]["message"]["content"])
        return "" # Fallback for linter

    @staticmethod
    async def verify_mission_image(image_path: str, mission_title: str, mission_task: str, topic: str) -> Dict[str, Any]:
        """Analyzes an uploaded image to verify mission completion."""
        import base64
        
        try:
            with open(image_path, "rb") as image_file:
                base64_image = base64.b64encode(image_file.read()).decode('utf-8')
        except Exception as e:
            return {"verification_status": "rejected", "feedback_message": f"Could not read image: {e}"}

        system_prompt = "You are an AI Image Verification System for a school learning platform. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Mission: {mission_title}
        Task: {mission_task}
        Concept: {topic}

        Analyze the attached image. The student is submitting this photo as proof of their mission.
        IMPORTANT RULES:
        1. Identify exactly what is in the PHYSICAL photo. Do not hallucinate or guess invisible items.
        2. Even if the mission asks for multiple items, if the photo clearly shows AT LEAST ONE valid item related to the mission task, you MUST mark verification_status as "approved".
        
        OUTPUT FORMAT (JSON ONLY):
        {{
            "verification_status": "approved" or "rejected",
            "detected_object": "Literal description of what you clearly see in the photo (e.g. 'Table Salt')",
            "confidence_score": "e.g. 95%",
            "feedback_message": "A friendly, encouraging message for the student. If approved, congratulate them on finding this specific item."
        }}
        """

        return await AIService.call_vision_with_fallback(prompt, system_prompt, base64_image, mission_title)

    @staticmethod
    async def call_vision_with_fallback(prompt: str, system_prompt: str, base64_image: str, title: str = "Image Analysis") -> Dict[str, Any]:
        """Calls vision APIs with automatic fallback if primary (Gemini) fails or hits quota."""
        
        # 1. Try Primary (Gemini)
        try:
            print(f"DEBUG: Attempting Gemini Vision for '{title}'...")
            result = await AIService._call_gemini_vision(prompt, system_prompt, base64_image)
            # If Gemini returned a 429 message (caught in _call_gemini_vision try/except)
            if result.get("verification_status") == "rejected" and "Quota" in result.get("feedback_message", ""):
                 raise Exception("Gemini Quota Exceeded")
            return result
        except Exception as e:
            print(f"DEBUG: Gemini Vision failed or quota reached: {e}")
            
        # 2. Try Secondary (Groq Llama Vision)
        try:
            print(f"DEBUG: Falling back to Groq Vision for '{title}'...")
            return await AIService._call_groq_vision(prompt, system_prompt, base64_image, title)
        except Exception as e:
            print(f"DEBUG: Groq Vision Fallback failed: {e}")

        # 3. Final Fallback (OpenAI if available)
        if OPENAI_API_KEY:
            try:
                print(f"DEBUG: Falling back to OpenAI Vision for '{title}'...")
                return await AIService._call_openai_vision(prompt, system_prompt, base64_image, title)
            except Exception as e:
                print(f"DEBUG: OpenAI Vision Fallback failed: {e}")

        return {"verification_status": "rejected", "feedback_message": "All Vision AI providers are currently busy. Please try again in a few minutes!"}

    @staticmethod
    async def _call_gemini_vision(prompt: str, system_prompt: str, base64_image: str) -> Dict[str, Any]:
        try:
            # Removed unused imports: import base64, import io, from PIL import Image
            # The genai import is already at the top of the file.
            
            model = genai.GenerativeModel('gemini-2.0-flash')
            
            # Prepare image in the format expected by Gemini's generate_content
            image_part = {
                'mime_type': 'image/jpeg', # Assuming JPEG, adjust if other formats are possible
                'data': base64_image
            }
            
            # Combine system prompt and user prompt for Gemini
            # Gemini's generate_content can take a list of parts, including text and image
            content_parts = [
                {"text": system_prompt},
                {"text": prompt},
                image_part
            ]
            
            response = await asyncio.to_thread(
                model.generate_content,
                content_parts,
                generation_config=genai.types.GenerationConfig(
                    response_mime_type="application/json",
                )
            )
            
            res_content = response.text
            import re
            json_match = re.search(r'(\{.*\})', res_content, re.DOTALL)
            return json.loads(json_match.group(1)) if json_match else json.loads(res_content)
            
        except Exception as e:
            err_msg = str(e)
            print(f"Gemini Vision Error: {err_msg}")
            if "429" in err_msg or "quota" in err_msg.lower():
                return {"verification_status": "rejected", "feedback_message": "Quota Exceeded. Triggering Fallback..."}
            return {"verification_status": "rejected", "feedback_message": "Vision AI is sleepy. Try again later!"}

    @staticmethod
    async def _call_groq_vision(prompt: str, system_prompt: str, base64_image: str, mission_title: str) -> Dict[str, Any]:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }
        data = {
            "model": "meta-llama/llama-4-scout-17b-16e-instruct",
            "messages": [
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}
                        }
                    ]
                }
            ],
            "temperature": 0.2
        }
        try:
            print(f"DEBUG: Processing vision analysis for '{mission_title}'. Image size: {len(base64_image)} chars.")
            async with httpx.AsyncClient() as client:
                response = await client.post(url, headers=headers, json=data, timeout=120.0)
                if response.status_code != 200:
                    print(f"Groq Vision API Error: {response.status_code} - {response.text}")
                    return {"verification_status": "rejected", "feedback_message": f"AI is having trouble seeing clearly (Error {response.status_code}). Try again!"}
                
                res_content = response.json()["choices"][0]["message"]["content"]
                import re
                json_match = re.search(r'(\{.*\})', res_content, re.DOTALL)
                return json.loads(json_match.group(1)) if json_match else json.loads(res_content)
        except httpx.TimeoutException:
            print("Groq Vision Timeout: Request took longer than 120s")
            return {"verification_status": "rejected", "feedback_message": "AI analysis timed out. Your photo might be too large or complex!"}
        except Exception as e:
            print(f"Groq Vision Unexpected Error: {type(e).__name__}: {e}")
            return {"verification_status": "rejected", "feedback_message": "Explorer AI had a hiccup. Try a different angle!"}
        return {"verification_status": "error", "feedback_message": "Unknown vision processing error."}

    @staticmethod
    async def _call_openai_vision(prompt: str, system_prompt: str, base64_image: str, mission_title: str) -> Dict[str, Any]:
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json"
        }
        data = {
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}
                        }
                    ]
                }
            ],
            "max_tokens": 300
        }
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(url, headers=headers, json=data, timeout=120.0)
                response.raise_for_status()
                res_content = response.json()["choices"][0]["message"]["content"]
                import re
                json_match = re.search(r'(\{.*\})', res_content, re.DOTALL)
                return json.loads(json_match.group(1)) if json_match else json.loads(res_content)
        except Exception as e:
            print(f"OpenAI Vision Error: {e}")
            return {"verification_status": "rejected", "feedback_message": "Vision AI is sleepy. Try again later!"}
        return {"verification_status": "error", "feedback_message": "Unknown vision processing error."}

    @staticmethod
    async def _call_openai(prompt: str, system_prompt: str, is_json: bool = False) -> str:
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json"
        }
        data = {
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.5
        }
        async with httpx.AsyncClient() as client:
            response = await client.post(url, headers=headers, json=data, timeout=60.0)
            response.raise_for_status()
            result = response.json()
            return result["choices"][0]["message"]["content"]

    @staticmethod
    async def generate_chapter_content(text: str, subject: str, grade: int) -> Dict[str, Any]:
        """Converts textbook chapter text into a full structured learning bundle (Lesson + Games)."""
        system_prompt = f"You are an AI educational content generator for a gamified learning platform for school students for Grade {grade}."
        
        prompt = f"""
INPUT: A textbook chapter on {subject}.
CONTENT:
{str(text)[:6000]}

GOALS:
1. Provide a MASTER-CLASS detailed explanation. Do NOT just summarize.
2. The explanation must be at least 5-8 detailed paragraphs.
3. Use simple words but explain EVERYTHING in depth for a student.
4. Use formatting: # Headings, ## Subheadings, and **Bold** for key terms.
5. Extract key concepts and generate multiple game types.

INSTRUCTIONS:
Analyze the chapter content and generate the following JSON structure STRICTLY.
CRITICAL: ONLY OUTPUT THE JSON. DO NOT INCLUDE ANY CONVERSATIONAL TEXT.
Inside "lesson_detailed_explanation", use \n for newlines.

OUTPUT FORMAT (JSON ONLY):
{{
  "lesson_title": "Clear Attractive Title",
  "lesson_detailed_explanation": "EXHAUSTIVE, LONG, AND CLEAR EXPLANATION (5-8 paragraphs).",
  "key_concepts": ["Concept 1", "Concept 2"],
  "quiz": [{{ "question": "...", "options": ["...", "..."], "answer": "..." }}],
  "fill_blank": [{{ "question": "...", "answer": "..." }}],
  "true_false": [{{ "statement": "...", "answer": true }}],
  "matching_game": [{{ "term": "...", "definition": "..." }}],
  "puzzle_sequence": ["Step 1", "Step 2", "Step 3"]
}}
"""
        
        response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
        
        try:
            # More robust JSON extraction
            import re
            # Try to find JSON block which might be wrapped in ```json ... ```
            json_match = re.search(r'```json\s*(\{.*?\})\s*```', response_text, re.DOTALL)
            if not json_match:
                # Try to find any { ... } block
                json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            
            clean_json = json_match.group(1) if json_match else response_text
            # Final attempt to parse
            try:
                return json.loads(clean_json)
            except json.JSONDecodeError:
                # If it still fails, the AI might have included unescaped newlines in strings
                # This is a common failure for long prose in JSON
                fixed_json = re.sub(r'(?<!\\)\n', r'\\n', clean_json)
                # But actually, we should just ask the AI to be better. 
                # Let's try one more common fix: replace literal newlines inside quotes
                return json.loads(clean_json, strict=False)
        except Exception as e:
            print(f"CRITICAL: Failed to parse Chapter AI response.")
            print(f"RESPONSE WAS: {str(response_text)[:500]}...")
            raise Exception(f"AI failed to generate valid structured content. Technical error: {str(e)}")

    @staticmethod
    async def generate_lesson(topic: str, grade: int) -> Dict[str, Any]:
        system_prompt = f"You are an expert teacher for Grade {grade} students."
        prompt = f"""Explain the topic '{topic}' in simple language suitable for a Grade {grade} student.
        
        YOUR TASK: Provide a VERY DETAILED, LONG EXPLANATION. 
        - DO NOT summarize.
        - Explain every single aspect of '{topic}' in 6-10 detailed paragraphs.
        - Use simple words but be extremely thorough.
        - Use formatting like # for the main title, ## for sections, and bullet points.
        - Include examples and real-world analogies.
        
        Format your response in Markdown."""
        
        content = await AIService.generate_content(prompt, system_prompt)
        return {"content": content}

    @staticmethod
    async def generate_game(topic: str, game_type: str, difficulty: str = "medium") -> Dict[str, Any]:
        system_prompt = "You are a game designer for educational platforms. You MUST return ONLY valid JSON."
        
        prompts = {
            "quiz": f"Generate a 5-question multiple choice quiz about '{topic}' for a school student. Difficulty: {difficulty}. Return a JSON object with 'game_type': 'quiz', 'topic': '{topic}', 'questions': [{{'question': '...', 'options': ['...'], 'answer': '...'}}].",
            "fill_blank": f"Generate 5 'fill in the blank' questions about '{topic}'. Difficulty: {difficulty}. Return a JSON object with 'game_type': 'fill_blank', 'topic': '{topic}', 'questions': [{{'sentence': '... ____ ...', 'answer': '...'}}].",
            "memory_match": f"Generate 6 pairs of terms and their meanings/relations for '{topic}'. Return a JSON object with 'game_type': 'memory_match', 'topic': '{topic}', 'pairs': [{{'term': '...', 'definition': '...'}}].",
            "drag_drop": f"Generate a categorization task for '{topic}'. Return a JSON object with 'game_type': 'drag_drop', 'topic': '{topic}', 'categories': [{{'name': '...', 'items': ['...']}}]."
        }
        
        try:
            prompt = prompts.get(game_type, prompts["quiz"])
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            
            # Extract JSON from response if there's surrounding text
            import re
            json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
            return json.loads(response_text)
        except Exception as e:
            print(f"Failed to generate/parse AI game: {e}")
            # Fallback simple quiz
            return {
                "game_type": "quiz",
                "topic": topic,
                "questions": [
                    {
                        "question": f"Is '{topic}' an interesting subject?",
                        "options": ["Yes", "Absolutely", "I want to learn more", "AI is loading..."],
                        "answer": "Yes"
                    }
                ],
                "error": "Using fallback content. Please check AI API keys."
            }

    @staticmethod
    async def generate_adaptive_game(topic: str, game_type: str, last_score: float, level: int = 1, grade: int = 6) -> Dict[str, Any]:
        """Generates a new set of questions based on previous student performance and current difficulty level."""
        system_prompt = f"You are an AI educational game generator for Grade {grade} students. You MUST return ONLY valid JSON."
        
        condition_text = ""
        if last_score >= 100:
            condition_text = "The student has already completed a game with 100% accuracy. Generate COMPLETELY NEW questions, different from previous ones. Keep difficulty slightly HIGHER (Level UP)."
        elif last_score >= 70:
            condition_text = "The student performed well (70-99%). Provide slight variations in questions to reinforce concepts."
        else:
            condition_text = "The student struggled (<70%). Provide EASIER, more fundamental practice questions to build confidence."

        difficulty_map = {
            1: "Easy questions",
            2: "Medium questions",
            3: "Hard questions",
            4: "Challenge mode"
        }
        level_desc = difficulty_map.get(level, "Medium questions")

        prompt = f"""
        Subject: Integrated Science/Social
        Topic: {topic}
        Grade Level: Grade {grade}
        Current Level: {level} ({level_desc})

        CONDITION: {condition_text}

        INSTRUCTIONS:
        - Generate completely new questions different from previous ones.
        - Questions must test the same concept but using different examples or perspectives.
        - Ensure JSON is valid and strictly follows the schema.

        Generate:
        - 5 quiz questions (question, 4 options, 1 answer)
        - 5 fill in the blank questions (sentence with ____, 1 answer)
        - 3 true or false statements (statement, boolean answer)

        OUTPUT SCHEMA:
        {{
          "quiz": [{{ "question": "", "options": ["", "", "", ""], "answer": "" }}],
          "fill_blank": [{{ "question": "", "answer": "" }}],
          "true_false": [{{ "statement": "", "answer": true }}]
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
            return json.loads(response_text)
        except Exception as e:
            print(f"Failed to generate adaptive game: {e}")
            return {"error": "AI failed to generate adaptive content."}
    @staticmethod
    async def generate_custom_game(topic: str, grade: int, student_idea: str) -> Dict[str, Any]:
        """Translates a student's prompt into a playable educational game."""
        system_prompt = f"You are an AI Game Design Assistant for Grade {grade} students. You transform student ideas into educational games. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Subject: Educational Activity
        Topic: {topic}
        Grade Level: Grade {grade}
        Student's Idea: "{student_idea}"

        TASKS:
        1. Interpret the student's idea: "{student_idea}".
        2. Map it to one of these types: "quiz", "matching", or "sequence".
        3. Generate the game data following the existing platform structure.
        4. Ensure the content is academically accurate and relevant to {topic}.

        OUTPUT FORMAT:
        {{
            "game_title": "Fun title inspired by the student idea",
            "game_type": "quiz" | "matching" | "sequence",
            "description": "Short catchy description",
            "rules": "Simple rules for the student",
            "game_data": {{ 
                // IF QUIZ: "questions": [{{ "question": "", "options": ["", ""], "answer": "" }}]
                // IF MATCHING: "pairs": [{{ "term": "", "definition": "" }}]
                // IF SEQUENCE: "steps": ["", "", ""]
            }}
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            
            # Robust JSON extraction
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            if json_match:
                extracted_json = json.loads(json_match.group(1))
            else:
                extracted_json = json.loads(response_text)
            
            # Normalize game_type: Allow 'puzzle' as alias for 'sequence'
            if extracted_json.get("game_type") == "puzzle":
                extracted_json["game_type"] = "sequence"
            
            # Ensure game_data matches the type
            g_type = extracted_json.get("game_type")
            g_data = extracted_json.get("game_data", {})
            
            if g_type == "sequence" and "steps" not in g_data:
                if "sequence" in g_data: g_data["steps"] = g_data["sequence"]
                elif "puzzle" in g_data: g_data["steps"] = g_data["puzzle"]
                extracted_json["game_data"] = g_data

            return extracted_json
        except Exception as e:
            print(f"Failed to generate custom game: {e}")
            return {"error": "AI failed to design your game. Try a different idea!"}

    @staticmethod
    async def generate_missions(topic: str, grade: int) -> List[Dict[str, Any]]:
        """Generates gamified real-world learning missions for a topic."""
        system_prompt = f"You are an AI Real-World Learning Mission Generator for Grade {grade} students. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Topic: {topic}
        Grade Level: Grade {grade}

        TASK: Generate 2 safe, engaging, and practical learning missions related to {topic}.
        Each mission MUST encourage students to step away from the screen and observe or act in the real world.
        
        STRUCTURE EACH MISSION WITH:
        - mission_title: Fun and catchy.
        - mission_description: Motivating summary.
        - activity_task: The main goal (e.g., "Find 3 types of leaves").
        - step_by_step_instructions: A list of 3-5 simple actions.
        - photo_upload_requirement: What should they photograph as proof?
        - observation_question: A question about what they see offline.
        - quiz_question: A follow-up question to test learning.
        - reward_points: Number of points (e.g., 50, 100).
        - reward_badge: A creative name for an achievement badge.

        OUTPUT FORMAT (JSON ONLY):
        {{
            "missions": [
                {{
                    "mission_title": "",
                    "mission_description": "",
                    "activity_task": "",
                    "step_by_step_instructions": ["", "", ""],
                    "photo_upload_requirement": "",
                    "observation_question": "",
                    "quiz_question": "",
                    "reward_points": 50,
                    "reward_badge": ""
                }}
            ]
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            data = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return data.get("missions", [])
        except Exception as e:
            print(f"Failed to generate missions for {topic}: {e}")
            return []

    @staticmethod
    async def analyze_student_behavior(student_name: str, grade: int, history_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyzes a student's learning history and generates a cognitive profile/learning twin."""
        system_prompt = f"You are an expert AI Learning Analyst creating a 'Learning Twin' profile for a student. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Student Name: {student_name}
        Grade Level: {grade}
        
        Learning History Data:
        {json.dumps(history_data, indent=2)}

        TASK:
        Analyze the student's performance data (quiz scores, mission successes, activity types) and generate a comprehensive learning profile.
        
        INFER THE FOLLOWING:
        1. strong_topics: Areas where the student scores high or completes missions easily.
        2. weak_topics: Areas where the score is consistently low (<70%). If not enough data, make a generalized guess based on typical Grade {grade} pain points.
        3. learning_style: Guess based on activity types. E.g., if they do well on 'missions' (real world), they are 'Kinesthetic'. If they do well on 'quizzes', they are 'Logical/Textual'. If they do well on 'drag_drop'/'memory_match', they are 'Visual'. 
        4. learning_speed: 'Fast', 'Medium', or 'Needs Pacing'.
        5. recommendations: Provide 3 actionable pieces of advice (e.g. "Play more visual puzzle games for Electricity").

        OUTPUT FORMAT (JSON ONLY):
        {{
            "student_profile": {{
                "strong_topics": ["Topic 1", "Topic 2"],
                "weak_topics": ["Topic 3"],
                "learning_style": "Visual / Kinesthetic / Auditory / Logical",
                "learning_speed": "Fast / Medium / Needs Pacing",
                "recommended_actions": ["Action 1", "Action 2", "Action 3"]
            }},
            "recommendations": ["Action 1", "Action 2", "Action 3"]
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed
        except Exception as e:
            print(f"Failed to generate learning twin for {student_name}: {e}")
            # Safe Fallback
            return {
                "student_profile": {
                    "strong_topics": ["General Science"],
                    "weak_topics": ["Needs more data"],
                    "learning_style": "Visual",
                    "learning_speed": "Medium",
                    "recommended_actions": ["Play more games to build your profile!"]
                },
                "recommendations": ["Play more games to build your profile!"]
            }

    @staticmethod
    async def generate_knowledge_graph(topic: str, grade: int, text_content: str) -> Dict[str, Any]:
        """Extracts a hierarchical concept graph map from textbook text."""
        system_prompt = f"You are an AI Educational Knowledge Engineer mapping concepts for Grade {grade}. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Topic: {topic}
        Content Selection:
        {str(text_content)[:6000]}
        
        TASK:
        Extract the core concepts from the text as 'nodes', and determine the 'prerequisite' or 'related' relationships between them as 'edges'.
        Keep concept names extremely concise (1-3 words).
        
        OUTPUT FORMAT (JSON ONLY):
        {{
            "nodes": [
                {{ "name": "Photosynthesis", "description": "The process by which plants make food." }},
                {{ "name": "Chlorophyll", "description": "Green pigment absorbing light." }}
            ],
            "edges": [
                {{ "source": "Chlorophyll", "target": "Photosynthesis", "relationship": "requires" }}
            ]
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed
        except Exception as e:
            print(f"Failed to generate knowledge graph for {topic}: {e}")
            return {"nodes": [], "edges": []}

    @staticmethod
    async def analyze_topic_struggle(student_name: str, topic: str, grade: int, weak_concept: str, concept_graph: dict) -> Dict[str, Any]:
        """Analyzes a student's struggle against the pre-computed concept graph."""
        system_prompt = f"You are an AI Academic Advisor for Grade {grade}. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Student: {student_name}
        General Topic: {topic}
        Struggling Concept: {weak_concept}
        
        Knowledge Graph for Topic:
        {json.dumps(concept_graph, indent=2)}

        TASK:
        The student is failing at '{weak_concept}'. Look at the provided Knowledge Graph to find what concepts are PRE-REQUISITES for '{weak_concept}'.
        Generate a targeted revision strategy focusing on those prerequisites.
        
        OUTPUT FORMAT (JSON ONLY):
        {{
            "concept_graph": {json.dumps(concept_graph)},
            "prerequisite_topics": ["List of simpler concepts they need to review first based on the graph"],
            "recommended_revision": ["Actionable step 1", "Actionable step 2"]
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed
        except Exception as e:
            print(f"Failed to analyze topic struggle: {e}")
            return {
                "concept_graph": concept_graph,
                "prerequisite_topics": [topic],
                "recommended_revision": ["Review the core concepts again."]
            }
    @staticmethod
    async def generate_battle_questions(topic: str, grade: int) -> List[Dict[str, Any]]:
        """Generates 10 competitive MCQs for a battle session."""
        system_prompt = f"You are an AI Quiz Master for Grade {grade}. You MUST return ONLY valid JSON."
        
        prompt = f"""
        Topic: {topic}
        TASK:
        Generate exactly 10 high-quality Multiple Choice Questions (MCQs) for a competitive battle.
        Each question must have 4 options and 1 correct answer.
        The questions should vary in difficulty from easy to hard.
        
        OUTPUT FORMAT (JSON ONLY):
        [
            {{
                "question": "What is the capital of France?",
                "options": ["London", "Berlin", "Paris", "Madrid"],
                "answer": "Paris"
            }}
        ]
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\[.*\])', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed[:10]
        except Exception as e:
            print(f"Failed to generate battle questions for {topic}: {e}")
            # Fallback
            return [{
                "question": f"What is the core concept of {topic}?",
                "options": ["Concept A", "Concept B", "Concept C", "Concept D"],
                "answer": "Concept A"
            }] * 10

    @staticmethod
    async def get_tutor_response(question: str, history: List[Dict[str, str]], grade: int = 6) -> Dict[str, Any]:
        """Generates a conversational explanation as a Tutor."""
        system_prompt = (
            f"You are a friendly AI Voice Tutor for Grade {grade}. "
            "Explain concepts clearly and simply. Keep responses concise (2-3 sentences max) "
            "so they sound natural when spoken. Always suggest a follow-up question. "
            "You MUST return ONLY valid JSON."
        )
        
        # Build history context
        history_text = ""
        for h in history[-3:]: # Last 3 turns for context
            q = h.get("student_question", "")
            a = h.get("ai_response", "")
            history_text += f"Student: {q}\nTutor: {a}\n"

        prompt = f"""
        Conversation History:
        {history_text}
        
        Student Question: {question}
        
        TASK:
        Provide an encouraging explanation.
        Suggest a follow-up question to engage the student.
        
        OUTPUT FORMAT (JSON ONLY):
        {{
            "student_question": "{question}",
            "ai_response": "Explanation here",
            "follow_up_question": "Follow-up question here"
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed
        except Exception as e:
            print(f"Tutor AI Error: {e}")
            return {
                "student_question": question,
                "ai_response": "I'm sorry, I'm having a bit of trouble thinking right now. Could you ask me that again?",
                "follow_up_question": "What would you like to learn about?"
            }

    @staticmethod
    async def generate_lesson_dialogue(topic_title: str, lesson_content: str, grade: int = 6) -> List[str]:
        """Converts a standard lesson into a series of short teacher dialogue lines."""
        system_prompt = (
            f"You are a friendly AI Avatar Teacher for Grade {grade}. "
            "Your goal is to break down a lesson into small, engaging dialogue pieces "
            "suitable for a 3D classroom experience. Use very friendly language."
        )
        
        prompt = f"""
        Topic: {topic_title}
        Lesson Content:
        {lesson_content[:5000]}
        
        TASK:
        Transform this lesson into exactly 5-8 short dialogue lines.
        Each line should be a single thought or a friendly explanation (1-2 sentences).
        The dialogue should flow naturally, starting with a welcome and ending with an 
        invitation to play a game.
        
        OUTPUT FORMAT (JSON ONLY):
        {{
            "dialogue": [
                "Hello! Welcome to our virtual lab today.",
                "Line 2...",
                "Final line: Ready to test your skills?"
            ]
        }}
        """
        
        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed.get("dialogue", ["Welcome to the classroom! Let's get started."])
        except Exception as e:
            print(f"Dialogue Generation Error: {e}")
            # Rich Static Fallback - High quality even when offline
            return [
                f"Hello everyone! Welcome back to our learning session on {topic_title}.",
                "I'm so excited to explore this together with you today.",
                "We'll be looking at the core concepts and how they apply in the real world.",
                "Follow along with the board as we go through the key points.",
                "Once you're ready, we've got some fun games to test what you've learned! Let's begin."
            ]

    @staticmethod
    async def analyze_diagram(image_path: str) -> Dict[str, Any]:
        """Uses AI Vision to analyze a diagram and identify important labels."""
        import base64
        try:
            with open(image_path, "rb") as image_file:
                base64_image = base64.b64encode(image_file.read()).decode('utf-8')
        except Exception as e:
            return {"error": f"Could not read image: {e}"}

        system_prompt = "You are an AI Diagram Analyzer. You MUST return ONLY valid JSON."
        prompt = """
        Analyze the attached textbook diagram with extreme precision.
        1. Identify the comprehensive main topic of the diagram.
        2. Extract EVERY single text label, part name, or scientific concept shown in the diagram.
        3. Specifically look for text associated with lines or arrows indicating parts of a setup or biological structure.
        4. Include equipment names, chemical formulas, and procedural steps shown in the image.
        
        OUTPUT FORMAT (JSON ONLY):
        {
            "topic": "Precise Diagram Topic",
            "labels": ["Comprehensive Label 1", "Comprehensive Label 2", "..."],
            "description": "Detailed explanation of the process/structure shown"
        }
        """

        try:
            response_text = await AIService.call_vision_with_fallback(prompt, system_prompt, base64_image, "Diagram Analysis")
            if isinstance(response_text, str):
                 import re
                 json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
                 return json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return response_text
        except Exception as e:
            print(f"Diagram Analysis Error: {e}")
            return {"error": "Failed to analyze diagram"}

    @staticmethod
    async def generate_diagram_games(topic: str, labels: List[str]) -> List[Dict[str, Any]]:
        """Converts identified labels into game configurations."""
        system_prompt = "You are an Educational Game Designer. You MUST return ONLY valid JSON."
        prompt = f"""
        Topic: {topic}
        Labels: {labels}
        
        Create 3 educational games based on these labels:
        1. "labeling": Match labels to their specific functions/descriptions.
        2. "puzzle": Sequence the steps in logical order.
        
        CRITICAL RULES:
        - Each item in 'questions' array MUST have "label" and "description" keys.
        - "description" should be a meaningful hint or function of the part.
        
        OUTPUT FORMAT (JSON ONLY):
        {{
            "generated_games": [
                {{
                    "type": "labeling",
                    "title": "Label the Diagram",
                    "data": {{
                        "questions": [
                            {{ "label": "Label 1", "description": "Description of Label 1" }},
                            ...
                        ]
                    }}
                }},
                ...
            ]
        }}
        """

        try:
            response_text = await AIService.generate_content(prompt, system_prompt, is_json=True)
            import re
            json_match = re.search(r'(\{.*\})', response_text, re.DOTALL)
            parsed = json.loads(json_match.group(1)) if json_match else json.loads(response_text)
            return parsed.get("generated_games", [])
        except Exception as e:
            print(f"Game Generation Error: {e}")
            return []

    @staticmethod
    async def generate_formal_diagram_games(base64_image: str) -> Dict[str, Any]:
        """Formal implementation for Diagram to Game Generator spec."""
        system_prompt = "You are a senior educational AI engineer. You MUST return ONLY valid JSON."
        prompt = """
        Analyze this educational diagram with extreme precision.
        
        TASK:
        1. Extract the 'diagram_title' (e.g. "Water Cycle").
        2. Extract a list of 'labels' (comprehensive list of parts/concepts).
        3. Extract 'relationships' (step-by-step process or structural connections).
        
        Based on this, generate three educational games:
        - "labeling": Matching labels to positions/descriptions.
        - "drag_drop_sequence": Arranging the process steps in order.
        - "puzzle": Instruction for reassembling pieces.
        
        OUTPUT FORMAT (JSON ONLY):
        {
          "diagram_title": "...",
          "diagram_labels": ["...", "..."],
          "generated_games": [
            {
              "game_type": "labeling",
              "instructions": "Match each label to the correct part of the diagram.",
              "data": { "questions": [{"label": "Name", "description": "Hint"}] }
            },
            {
              "game_type": "drag_drop_sequence",
              "instructions": "Arrange the steps of the process in the correct order.",
              "data": { "steps": ["Step 1", "Step 2", "..."] }
            },
            {
              "game_type": "puzzle",
              "instructions": "Reconstruct the diagram by arranging the puzzle pieces.",
              "data": { "pieces": [1, 2, 3, 4, 5, 6, 7, 8, 9] }
            }
          ]
        }
        """

        try:
            # Using the new resilient fallback system
            result = await AIService.call_vision_with_fallback(prompt, system_prompt, base64_image, "Formal Diagram Generation")
            
            # If the result is already a dict (from our wrappers)
            if isinstance(result, dict) and "diagram_title" in result:
                return result
                
            # If it's a string, parse it
            if isinstance(result, str):
                import re
                json_match = re.search(r'(\{.*\})', result, re.DOTALL)
                parsed = json.loads(json_match.group(1)) if json_match else json.loads(result)
                return parsed
                
            # If the fallback failed or returned something else
            if "feedback_message" in result and "Quotas" in str(result):
                 return {"error": "AI is busy. Please try again later."}
                 
            return result
        except Exception as e:
            print(f"Formal Diagram Analysis Error: {e}")
            return {"error": "Diagram could not be analyzed. Please upload a clearer educational diagram."}

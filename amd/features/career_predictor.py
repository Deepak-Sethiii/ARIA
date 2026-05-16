"""
Feature 6 (CREATIVE): Career Trajectory Predictor
Projects future career paths based on current resume.
"""
from llm import chat_json, MODEL
from vector_store import find_similar_profiles


PREDICTOR_PROMPT = """You are ARIA's Career Trajectory Predictor. Given a candidate's resume,
project three possible career paths with realistic salary bands and key decision points.

Consider:
- Industry growth trends
- Skill transferability
- Historical career patterns for similar profiles
- Market demand signals
- Geographic factors

Output this exact JSON:
{
    "current_position": {
        "title": "Current/most recent title",
        "level": "Junior/Mid/Senior/Lead/Director/VP",
        "estimated_salary_range": "₹X-Y LPA",
        "years_experience": 0
    },
    "paths": [
        {
            "name": "Conservative",
            "emoji": "🛡️",
            "description": "Stay on current trajectory, steady growth",
            "milestones": [
                {"year": 1, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"},
                {"year": 3, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"},
                {"year": 5, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"}
            ],
            "probability": "65%",
            "risk": "Low",
            "ceiling": "Where this path maxes out"
        },
        {
            "name": "Ambitious",
            "emoji": "🚀",
            "description": "Aggressive moves, higher risk-reward",
            "milestones": [
                {"year": 1, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"},
                {"year": 3, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"},
                {"year": 5, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"}
            ],
            "probability": "20%",
            "risk": "High",
            "ceiling": "Where this path could go"
        },
        {
            "name": "Pivot",
            "emoji": "🔄",
            "description": "Career change leveraging transferable skills",
            "milestones": [
                {"year": 1, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"},
                {"year": 3, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"},
                {"year": 5, "title": "Projected title", "salary": "₹X LPA", "key_move": "What happens"}
            ],
            "probability": "15%",
            "risk": "Medium",
            "ceiling": "Where this path leads"
        }
    ],
    "inflection_points": [
        {"timing": "When", "decision": "What decision", "impact": "How it changes trajectory"}
    ],
    "industry_trends": [
        {"trend": "Relevant trend", "impact_on_candidate": "How it affects them", "action": "What to do about it"}
    ],
    "wildcard": "One unexpected opportunity the candidate might not have considered"
}"""


def predict_career(resume_text: str) -> dict:
    """Predict career trajectories for a candidate."""
    # Get similar profiles for trajectory context
    similar = []
    try:
        similar = find_similar_profiles(resume_text, limit=10)
    except Exception:
        pass

    context = ""
    if similar:
        context = f"\n\nSIMILAR CAREER TRAJECTORIES IN DATABASE ({len(similar)} profiles):\n"
        for s in similar[:3]:
            context += f"- {s.get('resume_snippet', 'N/A')[:200]}\n"

    messages = [
        {"role": "system", "content": PREDICTOR_PROMPT},
        {"role": "user", "content": f"CANDIDATE RESUME:\n{resume_text}{context}"},
    ]
    return chat_json(messages, temperature=0.6)

"""
Feature 2: Ghost Profile Engine
Synthesizes a profile of the person who most likely got the job.
"""
from llm import chat_json, MODEL
from vector_store import find_similar_profiles, store_profile


GHOST_PROMPT = """You are ARIA's Ghost Profile Engine. Given a candidate's resume and a target job description,
you must synthesize the profile of the person who MOST LIKELY got this job.

Use these signals:
- What the JD explicitly asks for
- What's implicitly valued (company stage, culture signals, tech stack)
- Industry hiring patterns for this role level
- Career trajectory patterns that match this company's hiring

Output this exact JSON:
{
    "ghost": {
        "education": "Ghost's likely education background",
        "experience_years": 0,
        "career_path": "Brief career trajectory description",
        "key_skills": ["skill1", "skill2", "skill3", "skill4", "skill5"],
        "differentiators": ["What makes the ghost stand out - thing 1", "thing 2", "thing 3"],
        "content_presence": "Ghost's online presence and thought leadership",
        "network_strength": "Ghost's networking and connection quality",
        "signal": "One-word archetype (e.g., 'Operator-turned-thought-leader')"
    },
    "candidate": {
        "education": "Candidate's education from resume",
        "experience_years": 0,
        "career_path": "Candidate's career trajectory",
        "key_skills": ["skill1", "skill2", "skill3"],
        "differentiators": ["What candidate has going for them"],
        "content_presence": "Candidate's online presence",
        "network_strength": "Candidate's networking signals",
        "signal": "One-word archetype"
    },
    "comparison": [
        {"dimension": "Dimension name", "candidate": "Candidate status", "ghost": "Ghost status", "gap": "small/medium/large", "closeable": true}
    ],
    "match_percentage": 75,
    "closest_gaps_to_close": [
        {"gap": "Description of the gap", "effort": "low/medium/high", "impact": "Description of impact if closed", "timeframe": "How long to close"}
    ],
    "encouragement": "One motivating sentence about how close they actually are"
}"""


def generate_ghost_profile(resume_text: str, job_description: str) -> dict:
    """Generate ghost profile comparison."""
    # Store this profile for cohort intelligence
    try:
        store_profile(resume_text, {"target_role": "general", "source": "ghost_analysis"})
    except Exception:
        pass  # Non-critical — don't fail if Qdrant is down

    # Find similar profiles for context
    similar = []
    try:
        similar = find_similar_profiles(resume_text, limit=5)
    except Exception:
        pass

    similar_context = ""
    if similar:
        similar_context = f"\n\nSIMILAR PROFILES IN DATABASE ({len(similar)} found):\n"
        for s in similar[:3]:
            similar_context += f"- Score: {s.get('score', 'N/A')}, Snippet: {s.get('resume_snippet', 'N/A')[:200]}\n"

    messages = [
        {"role": "system", "content": GHOST_PROMPT},
        {"role": "user", "content": f"CANDIDATE RESUME:\n{resume_text}\n\nTARGET JOB DESCRIPTION:\n{job_description}{similar_context}"},
    ]

    return chat_json(messages, temperature=0.5)

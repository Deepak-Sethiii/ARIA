"""
Feature 7 (CREATIVE): Skill Gap Roadmap Generator
Personalized 90-day upskilling plan.
"""
from llm import chat_json, MODEL


ROADMAP_PROMPT = """You are ARIA's Skill Gap Roadmap Generator. Given a candidate's resume and target role,
create a detailed, actionable 90-day upskilling plan.

Be SPECIFIC — name exact courses (Coursera, Udemy, YouTube channels), projects to build,
certifications to get, and communities to join. No generic advice.

Output this exact JSON:
{
    "current_skills": ["skill1", "skill2", "skill3"],
    "required_skills": ["skill1", "skill2", "skill3", "skill4"],
    "skill_gaps": [
        {"skill": "Missing skill", "importance": "critical/important/nice-to-have", "current_level": 0, "needed_level": 10}
    ],
    "roadmap": {
        "phase_1": {
            "name": "Foundation (Days 1-30)",
            "emoji": "🏗️",
            "goal": "What to achieve by end of phase",
            "tasks": [
                {"week": 1, "task": "Specific task", "resource": "Exact course/tutorial URL or name", "hours": 10, "deliverable": "What you'll have completed"},
                {"week": 2, "task": "Specific task", "resource": "Exact course/tutorial", "hours": 10, "deliverable": "What you'll have completed"},
                {"week": 3, "task": "Specific task", "resource": "Exact resource", "hours": 10, "deliverable": "What you'll produce"},
                {"week": 4, "task": "Specific task", "resource": "Exact resource", "hours": 10, "deliverable": "What you'll produce"}
            ]
        },
        "phase_2": {
            "name": "Building (Days 31-60)",
            "emoji": "🔨",
            "goal": "What to achieve by end of phase",
            "tasks": [
                {"week": 5, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"},
                {"week": 6, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"},
                {"week": 7, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"},
                {"week": 8, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"}
            ]
        },
        "phase_3": {
            "name": "Mastery (Days 61-90)",
            "emoji": "🎯",
            "goal": "What to achieve by end of phase",
            "tasks": [
                {"week": 9, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"},
                {"week": 10, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"},
                {"week": 11, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"},
                {"week": 12, "task": "Task", "resource": "Resource", "hours": 10, "deliverable": "Deliverable"}
            ]
        }
    },
    "portfolio_projects": [
        {"project": "Project name", "description": "What to build", "skills_demonstrated": ["skill1", "skill2"], "estimated_hours": 20}
    ],
    "certifications": [
        {"name": "Certification name", "provider": "Provider", "cost": "Free/$XX", "time": "X hours", "value": "Why it matters"}
    ],
    "total_hours": 120,
    "confidence_boost": "Motivating statement about how this plan changes their trajectory"
}"""


def generate_skill_roadmap(resume_text: str, target_role: str) -> dict:
    """Generate a 90-day skill gap roadmap."""
    messages = [
        {"role": "system", "content": ROADMAP_PROMPT},
        {"role": "user", "content": f"CANDIDATE RESUME:\n{resume_text}\n\nTARGET ROLE:\n{target_role}"},
    ]
    return chat_json(messages, temperature=0.5)

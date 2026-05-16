"""
Feature 5: JD Truthfulness Audit
Scores job descriptions for honesty and red flags.
"""
from llm import chat_json, MODEL


AUDIT_PROMPT = """You are ARIA's JD Truthfulness Auditor. You analyze job descriptions with brutal honesty,
identifying vague language, unrealistic expectations, and red flags that candidates should know about.

You cross-reference against known industry patterns:
- "Collaborative culture" often masks top-down orgs
- "Competitive salary" often means below market
- "Wear many hats" often means understaffed
- "Fast-paced environment" can mean chaotic management
- "Work-life balance" posted at odd hours is ironic
- Requiring 10+ years for a "junior" role
- Listing 20+ required skills
- Vague growth promises with no structure

Output this exact JSON:
{
    "company": "Company name if identifiable, else 'Not specified'",
    "role": "Role title",
    "overall_score": 65,
    "grade": "A/B/C/D/F",
    "red_flags": [
        {"claim": "What the JD says", "reality": "What it likely means", "severity": "high/medium/low", "emoji": "❌/⚠️"}
    ],
    "green_flags": [
        {"claim": "What the JD says", "why_good": "Why this is a genuine positive signal", "emoji": "✅"}
    ],
    "vague_language": [
        {"phrase": "The vague phrase", "translation": "What it actually means", "suggestion": "What they should have written instead"}
    ],
    "salary_analysis": {
        "explicit_range": "If stated in JD, else null",
        "estimated_market_range": "Based on role level and signals",
        "likely_actual": "Best guess of actual compensation",
        "verdict": "Fair/Below Market/Above Market/Unclear"
    },
    "role_reality": {
        "actual_seniority": "What level this role actually is vs. what's advertised",
        "actual_scope": "What you'll really be doing day-to-day",
        "growth_potential": "Realistic growth assessment",
        "autonomy_level": "How much real ownership you'll have"
    },
    "culture_signals": {
        "positive": ["Genuine positive culture signals"],
        "concerning": ["Concerning culture signals"],
        "verdict": "Overall culture assessment"
    },
    "candidate_advice": "2-3 sentences of direct advice for someone considering this role",
    "better_alternatives_criteria": "What to look for in similar roles with better honesty scores"
}"""


def audit_job_description(jd_text: str) -> dict:
    """Audit a job description for truthfulness."""
    messages = [
        {"role": "system", "content": AUDIT_PROMPT},
        {"role": "user", "content": f"JOB DESCRIPTION TO AUDIT:\n\n{jd_text}"},
    ]
    return chat_json(messages, temperature=0.4)

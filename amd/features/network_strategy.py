"""
Feature 8 (CREATIVE): Networking Strategy Engine
Identifies who to connect with and generates outreach templates.
"""
from llm import chat_json, MODEL


NETWORK_PROMPT = """You are ARIA's Networking Strategy Engine. Given a candidate's resume and target role,
create a strategic networking plan that accelerates their job search.

Be tactical and specific — not generic "network more" advice.

Output this exact JSON:
{
    "networking_score": 65,
    "current_network_assessment": "Assessment of their current networking based on resume signals",
    "target_connections": [
        {
            "archetype": "Type of person to connect with",
            "emoji": "🎯",
            "why": "Why this connection matters",
            "where_to_find": "Specific platforms, events, or communities",
            "how_many": 5,
            "outreach_template": "A personalized, non-generic outreach message template",
            "expected_response_rate": "15-25%"
        }
    ],
    "communities": [
        {
            "name": "Specific community name",
            "platform": "Platform (Slack, Discord, LinkedIn Group, etc.)",
            "why": "Why this community matters",
            "engagement_strategy": "How to become visible here"
        }
    ],
    "content_strategy": {
        "platform": "Best platform for this person",
        "content_types": ["Type 1", "Type 2"],
        "posting_frequency": "How often",
        "topic_ideas": ["Specific topic 1", "Specific topic 2", "Specific topic 3"],
        "expected_impact": "How this builds their brand"
    },
    "events": [
        {"event_type": "Type of event", "examples": "Specific examples", "networking_tactic": "What to do there"}
    ],
    "thirty_day_plan": [
        {"week": 1, "actions": ["Action 1", "Action 2"], "goal": "Week goal"},
        {"week": 2, "actions": ["Action 1", "Action 2"], "goal": "Week goal"},
        {"week": 3, "actions": ["Action 1", "Action 2"], "goal": "Week goal"},
        {"week": 4, "actions": ["Action 1", "Action 2"], "goal": "Week goal"}
    ],
    "power_move": "One unconventional but high-impact networking move that most people won't do"
}"""


def generate_network_strategy(resume_text: str, target_role: str) -> dict:
    """Generate a strategic networking plan."""
    messages = [
        {"role": "system", "content": NETWORK_PROMPT},
        {"role": "user", "content": f"CANDIDATE RESUME:\n{resume_text}\n\nTARGET ROLE:\n{target_role}"},
    ]
    return chat_json(messages, temperature=0.6)

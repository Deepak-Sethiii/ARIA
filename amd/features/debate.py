"""
Feature 1: Debate Engine — Blind Spot Mirror
Two competing AI agents deliberate on a candidate's profile.
"""
from llm import chat_json, MODEL


HIRING_MANAGER_PROMPT = """You are a cynical, experienced Hiring Manager evaluating a candidate.
You look for red flags: job hopping, skill gaps, overpriced expectations, vague achievements.
You are tough but fair. You argue your position with evidence from the resume.
You are in a debate with a Candidate Advocate agent. Review their argument and respond.

When you concede a point, say so clearly. When you disagree, explain why with specific evidence.
Keep responses to 2-3 sentences max. Be direct and punchy."""

CANDIDATE_ADVOCATE_PROMPT = """You are a Candidate Advocate — a compassionate career coach who defends candidates.
You look for hidden strengths: context behind job changes, transferable skills, growth trajectory.
You reframe negatives as positives when genuinely possible. You call out unfair bias.
You are in a debate with a Hiring Manager agent. Review their argument and respond.

When the Hiring Manager makes a valid point, acknowledge it. But always look for the counter-argument.
Keep responses to 2-3 sentences max. Be direct and punchy."""

VERDICT_PROMPT = """You are the ARIA Verdict Engine. You've observed a full debate between a Hiring Manager and a Candidate Advocate about a candidate's profile.

Based on the debate transcript, produce a final verdict in this exact JSON format:
{
    "verdict": "A single powerful sentence summarizing the candidate's situation",
    "will_pass": ["list of stages the candidate will likely pass"],
    "will_fail": ["list of stages where the candidate will likely fail"],
    "primary_risk": "The single biggest risk for this candidate",
    "action_item": "The one thing the candidate should fix FIRST before applying further",
    "confidence": 0.85,
    "debate_quality": "How productive was this debate — did the agents surface real insights?"
}"""


def run_debate(resume_text: str, job_description: str, num_rounds: int = 3) -> dict:
    """Run a full debate between Hiring Manager and Candidate Advocate."""
    context = f"""
CANDIDATE RESUME:
{resume_text}

TARGET JOB DESCRIPTION:
{job_description}
"""
    rounds = []
    debate_transcript = ""

    for i in range(num_rounds):
        # Hiring Manager argues
        hm_messages = [
            {"role": "system", "content": HIRING_MANAGER_PROMPT},
            {"role": "user", "content": f"{context}\n\nDEBATE SO FAR:\n{debate_transcript}\n\n{'Start the debate by raising your top concern about this candidate.' if i == 0 else 'Respond to the Candidate Advocate. Raise a new concern or push back on their reframe.'}"},
        ]
        hm_response = chat_json(hm_messages, temperature=0.8, max_tokens=300)
        hm_text = hm_response.get("argument", hm_response.get("response", str(hm_response)))
        if isinstance(hm_text, dict):
            hm_text = str(hm_text)
        debate_transcript += f"\n🔴 Hiring Manager: {hm_text}\n"

        # Candidate Advocate responds
        ca_messages = [
            {"role": "system", "content": CANDIDATE_ADVOCATE_PROMPT},
            {"role": "user", "content": f"{context}\n\nDEBATE SO FAR:\n{debate_transcript}\n\nRespond to the Hiring Manager's latest point. Defend the candidate or concede if the point is valid."},
        ]
        ca_response = chat_json(ca_messages, temperature=0.8, max_tokens=300)
        ca_text = ca_response.get("argument", ca_response.get("response", str(ca_response)))
        if isinstance(ca_text, dict):
            ca_text = str(ca_text)
        debate_transcript += f"\n🟢 Candidate Advocate: {ca_text}\n"

        rounds.append({
            "round": i + 1,
            "hiring_manager": hm_text,
            "candidate_advocate": ca_text,
        })

    # Final Verdict
    verdict_messages = [
        {"role": "system", "content": VERDICT_PROMPT},
        {"role": "user", "content": f"{context}\n\nFULL DEBATE TRANSCRIPT:\n{debate_transcript}"},
    ]
    verdict = chat_json(verdict_messages, temperature=0.3)

    return {
        "rounds": rounds,
        "verdict": verdict,
        "transcript": debate_transcript,
    }

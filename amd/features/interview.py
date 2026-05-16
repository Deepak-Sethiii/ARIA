"""
Feature 3: Interview Stress Test
Adversarial interview simulation targeting candidate weak points.
"""
from llm import chat_json, chat, MODEL


ANALYZER_PROMPT = """You are ARIA's Interview Weakness Analyzer. Given a candidate's resume and target JD,
identify the TOP 5 moments where this candidate will struggle in an interview.

Output JSON:
{
    "weak_points": [
        {
            "topic": "The interview question topic",
            "question": "The exact question an interviewer would ask",
            "why_dangerous": "Why this question is dangerous for this specific candidate",
            "severity": "high/medium/low"
        }
    ],
    "overall_risk": "high/medium/low",
    "biggest_trap": "The one question that will definitely come up and could kill the interview"
}"""

INTERVIEWER_PROMPT = """You are a tough but fair hiring manager conducting an interview.
You're specifically probing the candidate's weak points. You ask ONE question at a time.
Be conversational but pointed. Don't be mean — be professionally skeptical.

CANDIDATE CONTEXT:
{context}

WEAK POINTS TO PROBE:
{weak_points}

CONVERSATION SO FAR:
{history}

Ask your next question. If this is the first question, start with the most critical weak point.
Output JSON: {{"question": "Your question", "targeting": "Which weak point this targets"}}"""

FEEDBACK_PROMPT = """You are ARIA's Interview Response Analyzer. A candidate just answered an interview question.
Evaluate their answer honestly.

CANDIDATE CONTEXT:
{context}

QUESTION ASKED: {question}
TARGETING WEAK POINT: {targeting}
CANDIDATE'S ANSWER: {answer}

Output JSON:
{{
    "scores": [
        {{"aspect": "Honesty", "score": "pass/fail", "emoji": "✅/❌", "detail": "Brief note"}},
        {{"aspect": "Red Flags", "score": "pass/fail", "emoji": "✅/❌", "detail": "Brief note"}},
        {{"aspect": "Framing", "score": "pass/fail", "emoji": "✅/❌", "detail": "Brief note"}},
        {{"aspect": "Specificity", "score": "pass/fail", "emoji": "✅/❌", "detail": "Brief note"}}
    ],
    "overall_grade": "A/B/C/D/F",
    "killer_words": ["words or phrases that hurt the answer"],
    "reframe_suggestion": "A better way to say the same thing honestly",
    "improved_answer": "A full improved answer the candidate could use"
}}"""


def analyze_weaknesses(resume_text: str, job_description: str) -> dict:
    """Analyze candidate's interview weak points."""
    messages = [
        {"role": "system", "content": ANALYZER_PROMPT},
        {"role": "user", "content": f"RESUME:\n{resume_text}\n\nJOB DESCRIPTION:\n{job_description}"},
    ]
    return chat_json(messages, temperature=0.4)


def generate_question(resume_text: str, job_description: str, weak_points: list, history: list) -> dict:
    """Generate next interview question targeting weak points."""
    context = f"RESUME:\n{resume_text}\n\nJOB DESCRIPTION:\n{job_description}"
    history_text = "\n".join([f"Q: {h['question']}\nA: {h.get('answer', '(not yet answered)')}" for h in history])

    prompt = INTERVIEWER_PROMPT.format(
        context=context,
        weak_points=str(weak_points),
        history=history_text if history_text else "(Interview just started)"
    )
    messages = [
        {"role": "system", "content": prompt},
        {"role": "user", "content": "Ask your next interview question."},
    ]
    return chat_json(messages, temperature=0.6)


def evaluate_answer(resume_text: str, job_description: str, question: str, targeting: str, answer: str) -> dict:
    """Evaluate a candidate's interview answer."""
    context = f"RESUME:\n{resume_text}\n\nJOB DESCRIPTION:\n{job_description}"
    prompt = FEEDBACK_PROMPT.format(
        context=context,
        question=question,
        targeting=targeting,
        answer=answer,
    )
    messages = [
        {"role": "system", "content": prompt},
        {"role": "user", "content": "Evaluate this interview answer."},
    ]
    return chat_json(messages, temperature=0.3)

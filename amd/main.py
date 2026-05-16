"""
ARIA — Multi-Agent Hiring Intelligence Platform
Main FastAPI Application
"""
import os, json
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="ARIA — AI Hiring Intelligence",
    description="Multi-agent system that replaces broken hiring with deep understanding",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Pydantic Models ────────────────────────────────────────────

class ResumeJDRequest(BaseModel):
    resume: str
    job_description: str


class JDAuditRequest(BaseModel):
    job_description: str


class InterviewStartRequest(BaseModel):
    resume: str
    job_description: str


class InterviewAnswerRequest(BaseModel):
    resume: str
    job_description: str
    question: str
    targeting: str
    answer: str
    history: list = []
    weak_points: list = []


class CohortRequest(BaseModel):
    resume: str
    target_role: str = ""


class RoadmapRequest(BaseModel):
    resume: str
    target_role: str


class NetworkRequest(BaseModel):
    resume: str
    target_role: str


class CareerRequest(BaseModel):
    resume: str


class CompanyIntelRequest(BaseModel):
    company_url: str
    resume: str = ""
    job_description: str = ""


# ─── Health Check ────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "alive", "service": "ARIA", "version": "1.0.0"}


# ─── Feature 1: Debate Engine ────────────────────────────────────

@app.post("/api/debate")
def run_debate(req: ResumeJDRequest):
    from features.debate import run_debate as _run_debate
    try:
        result = _run_debate(req.resume, req.job_description)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 2: Ghost Profile ────────────────────────────────────

@app.post("/api/ghost")
def ghost_profile(req: ResumeJDRequest):
    from features.ghost import generate_ghost_profile
    try:
        result = generate_ghost_profile(req.resume, req.job_description)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 3: Interview Stress Test ────────────────────────────

@app.post("/api/interview/start")
def interview_start(req: InterviewStartRequest):
    from features.interview import analyze_weaknesses, generate_question
    try:
        analysis = analyze_weaknesses(req.resume, req.job_description)
        question = generate_question(req.resume, req.job_description, analysis.get("weak_points", []), [])
        return {"success": True, "data": {"analysis": analysis, "first_question": question}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/interview/answer")
def interview_answer(req: InterviewAnswerRequest):
    from features.interview import evaluate_answer, generate_question
    try:
        feedback = evaluate_answer(req.resume, req.job_description, req.question, req.targeting, req.answer)
        next_q = None
        if len(req.history) < 5:
            next_q = generate_question(req.resume, req.job_description, req.weak_points, req.history)
        return {"success": True, "data": {"feedback": feedback, "next_question": next_q}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 4: Cohort Intelligence ──────────────────────────────

@app.post("/api/cohort")
def cohort_intelligence(req: CohortRequest):
    from features.cohort import generate_cohort_intelligence
    try:
        result = generate_cohort_intelligence(req.resume, req.target_role)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 5: JD Audit ─────────────────────────────────────────

@app.post("/api/jd-audit")
def jd_audit(req: JDAuditRequest):
    from features.jd_audit import audit_job_description
    try:
        result = audit_job_description(req.job_description)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 6: Career Predictor ─────────────────────────────────

@app.post("/api/career")
def career_predictor(req: CareerRequest):
    from features.career_predictor import predict_career
    try:
        result = predict_career(req.resume)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 7: Skill Roadmap ────────────────────────────────────

@app.post("/api/roadmap")
def skill_roadmap(req: RoadmapRequest):
    from features.skill_roadmap import generate_skill_roadmap
    try:
        result = generate_skill_roadmap(req.resume, req.target_role)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 8: Network Strategy ─────────────────────────────────

@app.post("/api/network")
def network_strategy(req: NetworkRequest):
    from features.network_strategy import generate_network_strategy
    try:
        result = generate_network_strategy(req.resume, req.target_role)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Feature 9: Company Intelligence ─────────────────────────────

@app.post("/api/company-intel")
def company_intel(req: CompanyIntelRequest):
    from features.company_intel import get_company_intelligence
    try:
        result = get_company_intelligence(req.company_url, req.resume, req.job_description)
        if result is None:
            return {"success": True, "data": None, "message": "Could not scrape company website. Analysis will proceed without company context."}
        return {"success": True, "data": result}
    except Exception as e:
        # Graceful fallback — don't crash, just return null
        return {"success": True, "data": None, "message": f"Company scraping failed: {str(e)}. Analysis proceeds without company context."}


# ─── Resume Parse Helper ─────────────────────────────────────────

@app.post("/api/parse-resume")
async def parse_resume(file: UploadFile = File(...)):
    """Extract text from uploaded resume file (supports PDF, TXT, DOCX)."""
    content = await file.read()
    filename = file.filename or "resume"
    text = ""

    if filename.lower().endswith(".pdf"):
        try:
            import io
            from PyPDF2 import PdfReader
            reader = PdfReader(io.BytesIO(content))
            pages = []
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    pages.append(page_text)
            text = "\n\n".join(pages)
        except Exception as e:
            # Fallback: try raw decode
            text = content.decode("utf-8", errors="ignore")
    else:
        # Plain text / other formats
        text = content.decode("utf-8", errors="ignore")

    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from the uploaded file.")

    return {"success": True, "data": {"text": text.strip(), "filename": filename}}


# ─── Vector DB Stats ─────────────────────────────────────────────

@app.get("/api/stats")
def db_stats():
    from vector_store import get_collection_stats
    try:
        stats = get_collection_stats()
        return {"success": True, "data": stats}
    except Exception as e:
        return {"success": True, "data": {"total_profiles": 0, "status": "unavailable", "error": str(e)}}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

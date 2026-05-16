"""
Feature 9: Company Intelligence Engine
Scrapes company website + public data to enrich all analysis.
Falls back gracefully if scraping fails — other features work as before.
"""
import re
import requests
from urllib.parse import urlparse, urljoin
from bs4 import BeautifulSoup
from llm import chat_json, MODEL

# ─── Scraper ────────────────────────────────────────────────────

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}

# Pages we try to scrape for maximum intel
TARGET_PATHS = [
    "/",               # Homepage
    "/about",          # About page
    "/about-us",
    "/careers",        # Careers page
    "/jobs",
    "/team",           # Team page
    "/culture",        # Culture page
    "/values",
    "/blog",           # Blog for recent activity
    "/press",          # Press/news
    "/news",
]


def _clean_text(html_text: str) -> str:
    """Extract clean text from HTML, stripping scripts/styles."""
    soup = BeautifulSoup(html_text, "html.parser")
    # Remove scripts, styles, nav, footer noise
    for tag in soup(["script", "style", "noscript", "iframe", "svg", "path"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    # Collapse whitespace
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    return "\n".join(lines)


def _extract_meta(soup: BeautifulSoup) -> dict:
    """Extract meta tags for quick company info."""
    meta = {}
    for tag in soup.find_all("meta"):
        name = tag.get("name", tag.get("property", "")).lower()
        content = tag.get("content", "")
        if name and content:
            if any(k in name for k in ["description", "title", "og:title", "og:description", "twitter:description"]):
                meta[name] = content[:500]
    title_tag = soup.find("title")
    if title_tag:
        meta["page_title"] = title_tag.get_text(strip=True)[:200]
    return meta


def scrape_company(company_url: str) -> dict:
    """
    Scrape company website for intel. Returns structured data.
    Returns None on failure — caller should treat as graceful fallback.
    """
    try:
        # Normalize URL
        if not company_url.startswith(("http://", "https://")):
            company_url = "https://" + company_url
        parsed = urlparse(company_url)
        base_url = f"{parsed.scheme}://{parsed.netloc}"

        scraped_pages = {}
        all_text_chunks = []
        meta_info = {}

        for path in TARGET_PATHS:
            url = urljoin(base_url, path)
            try:
                resp = requests.get(url, headers=HEADERS, timeout=8, allow_redirects=True)
                if resp.status_code == 200 and "text/html" in resp.headers.get("content-type", ""):
                    soup = BeautifulSoup(resp.text, "html.parser")
                    page_text = _clean_text(resp.text)

                    # Only keep if substantial content
                    if len(page_text) > 100:
                        # Trim to avoid overwhelming the LLM
                        trimmed = page_text[:3000]
                        scraped_pages[path] = trimmed
                        all_text_chunks.append(f"=== PAGE: {path} ===\n{trimmed}")

                    # Extract meta from homepage
                    if path == "/":
                        meta_info = _extract_meta(soup)

            except Exception:
                continue  # Skip failed pages silently

        if not scraped_pages:
            return None

        return {
            "company_url": base_url,
            "domain": parsed.netloc,
            "meta": meta_info,
            "pages_scraped": list(scraped_pages.keys()),
            "raw_content": "\n\n".join(all_text_chunks)[:12000],  # Cap at 12k chars for LLM context
        }

    except Exception:
        return None


# ─── LLM Analysis ───────────────────────────────────────────────

COMPANY_ANALYSIS_PROMPT = """You are ARIA's Company Intelligence Analyst. You've been given raw scraped content from a company's website.

Analyze this data and extract actionable intelligence for a job candidate preparing for this company.

SCRAPED COMPANY DATA:
{scraped_data}

CANDIDATE'S RESUME:
{resume}

JOB DESCRIPTION (if available):
{job_description}

Produce a comprehensive analysis in this exact JSON format:
{{
    "company_overview": {{
        "name": "Company name",
        "tagline": "What they do in one line",
        "industry": "Industry/sector",
        "stage": "Startup / Growth / Enterprise / Public",
        "estimated_size": "Rough employee count if detectable",
        "tech_stack": ["technologies mentioned on their site"],
        "culture_signals": ["key cultural values or signals from their content"]
    }},
    "interview_intel": {{
        "likely_values": ["values they'll test for based on their culture page"],
        "buzzwords_to_use": ["terms from their site you should mirror in interviews"],
        "red_flags_to_avoid": ["things this company likely screens against"],
        "questions_they_might_ask": [
            {{
                "question": "A likely interview question based on their values",
                "why": "Why they'd ask this",
                "sample_answer": "How to frame your answer"
            }}
        ]
    }},
    "culture_fit_score": {{
        "score": 75,
        "strengths": ["Where the candidate aligns with company culture"],
        "gaps": ["Where there might be culture friction"],
        "advice": "Specific advice for the candidate"
    }},
    "insider_tips": [
        {{
            "tip": "Actionable insight",
            "source": "Which page/section this came from",
            "impact": "high/medium/low"
        }}
    ],
    "resume_tailoring": [
        {{
            "current": "What your resume currently says/implies",
            "suggested": "How to reframe it for this company",
            "reason": "Why this works for them"
        }}
    ],
    "talking_points": ["Specific things to mention in your cover letter or interview that show you've done research"],
    "overall_readiness": "A brutally honest assessment of how ready this candidate is for THIS specific company"
}}"""


def analyze_company(scraped_data: dict, resume: str = "", job_description: str = "") -> dict:
    """Run LLM analysis on scraped company data."""
    raw = scraped_data.get("raw_content", "")
    meta_str = str(scraped_data.get("meta", {}))

    prompt = COMPANY_ANALYSIS_PROMPT.format(
        scraped_data=f"META: {meta_str}\n\nCONTENT:\n{raw}",
        resume=resume[:3000] if resume else "(not provided)",
        job_description=job_description[:2000] if job_description else "(not provided)",
    )

    messages = [
        {"role": "system", "content": prompt},
        {"role": "user", "content": "Analyze this company and provide actionable intelligence for the candidate."},
    ]
    result = chat_json(messages, temperature=0.4, max_tokens=3000)

    # Attach scraping metadata
    result["_meta"] = {
        "company_url": scraped_data.get("company_url"),
        "domain": scraped_data.get("domain"),
        "pages_scraped": scraped_data.get("pages_scraped", []),
        "scrape_success": True,
    }
    return result


# ─── Public API ──────────────────────────────────────────────────

def get_company_intelligence(company_url: str, resume: str = "", job_description: str = "") -> dict | None:
    """
    Full pipeline: scrape company → analyze with LLM.
    Returns None if scraping fails entirely (graceful fallback).
    """
    scraped = scrape_company(company_url)
    if scraped is None:
        return None

    return analyze_company(scraped, resume, job_description)

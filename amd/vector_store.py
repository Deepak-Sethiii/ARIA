"""
ARIA — Qdrant Vector Database Integration
Stores resume embeddings and profile data for cohort intelligence.
"""
import os, uuid, hashlib
from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
)
from dotenv import load_dotenv

load_dotenv()

QDRANT_URL = "https://f57826e7-56b4-40c4-a08a-d24dae495420.us-east4-0.gcp.cloud.qdrant.io"
QDRANT_API_KEY = os.getenv("QDRANT")
COLLECTION_NAME = "aria_profiles"
VECTOR_DIM = 384  # all-MiniLM-L6-v2 dimension

_client = None
_embedder = None


def get_client() -> QdrantClient:
    global _client
    if _client is None:
        _client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY, timeout=30)
    return _client


def get_embedder():
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer
        _embedder = SentenceTransformer("all-MiniLM-L6-v2")
    return _embedder


def ensure_collection():
    """Create collection if it doesn't exist."""
    client = get_client()
    collections = [c.name for c in client.get_collections().collections]
    if COLLECTION_NAME not in collections:
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(size=VECTOR_DIM, distance=Distance.COSINE),
        )


def embed_text(text: str) -> list[float]:
    """Generate embedding vector for text."""
    model = get_embedder()
    return model.encode(text).tolist()


def store_profile(resume_text: str, metadata: dict) -> str:
    """Store a resume profile in Qdrant. Returns point ID."""
    client = get_client()
    ensure_collection()
    vector = embed_text(resume_text[:2000])
    point_id = str(uuid.uuid4())
    client.upsert(
        collection_name=COLLECTION_NAME,
        points=[
            PointStruct(
                id=point_id,
                vector=vector,
                payload={
                    "resume_hash": hashlib.md5(resume_text.encode()).hexdigest(),
                    "resume_snippet": resume_text[:500],
                    **metadata,
                },
            )
        ],
    )
    return point_id


def find_similar_profiles(resume_text: str, limit: int = 20, role_filter: str = None) -> list[dict]:
    """Find similar profiles in the database."""
    client = get_client()
    ensure_collection()
    vector = embed_text(resume_text[:2000])
    query_filter = None
    if role_filter:
        query_filter = Filter(
            must=[FieldCondition(key="target_role", match=MatchValue(value=role_filter))]
        )
    results = client.query_points(
        collection_name=COLLECTION_NAME,
        query=vector,
        limit=limit,
        query_filter=query_filter,
    )
    return [{"score": r.score, **r.payload} for r in results.points]


def get_collection_stats() -> dict:
    """Get stats about stored profiles."""
    client = get_client()
    ensure_collection()
    info = client.get_collection(COLLECTION_NAME)
    return {"total_profiles": info.points_count, "status": info.status.value}

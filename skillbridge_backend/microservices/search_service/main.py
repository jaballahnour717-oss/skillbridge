"""
microservices/search_service/main.py
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SERVICE DE RECHERCHE AVANCÉE
Moteur de recherche full-text avec Elasticsearch
Indexation des freelances et missions en temps réel

Stack : FastAPI + Elasticsearch
"""

from fastapi import FastAPI, Query, HTTPException
from pydantic import BaseModel
from typing import Optional
from elasticsearch import Elasticsearch
import os

app = FastAPI(
    title="SkillBridge — Service de Recherche",
    description="Recherche full-text sur freelances et missions",
    version="1.0.0",
)

# Client Elasticsearch
es = Elasticsearch(os.getenv("ELASTICSEARCH_URL", "http://localhost:9200"))

FREELANCE_INDEX = "skillbridge_freelances"
JOB_INDEX       = "skillbridge_jobs"


# ─── SCHÉMAS ───────────────────────────────────────────────────

class FreelanceDocument(BaseModel):
    id:            int
    full_name:     str
    title:         str
    bio:           str
    skills:        list[str]
    city:          str
    hourly_rate:   float
    availability:  bool
    average_rating: float


class JobDocument(BaseModel):
    id:          int
    title:       str
    description: str
    category:    str
    skills:      list[str]
    budget_min:  float
    budget_max:  Optional[float]
    is_urgent:   bool
    status:      str


class SearchResult(BaseModel):
    total:   int
    results: list[dict]
    took_ms: int


# ─── CRÉATION DES INDEX ────────────────────────────────────────

def create_indices():
    """Créer les index Elasticsearch au démarrage"""

    freelance_mapping = {
        "mappings": {
            "properties": {
                "full_name":      {"type": "text", "analyzer": "french"},
                "title":          {"type": "text", "analyzer": "french"},
                "bio":            {"type": "text", "analyzer": "french"},
                "skills":         {"type": "keyword"},
                "city":           {"type": "keyword"},
                "hourly_rate":    {"type": "float"},
                "availability":   {"type": "boolean"},
                "average_rating": {"type": "float"},
            }
        }
    }

    job_mapping = {
        "mappings": {
            "properties": {
                "title":       {"type": "text", "analyzer": "french"},
                "description": {"type": "text", "analyzer": "french"},
                "category":    {"type": "keyword"},
                "skills":      {"type": "keyword"},
                "budget_min":  {"type": "float"},
                "budget_max":  {"type": "float"},
                "is_urgent":   {"type": "boolean"},
                "status":      {"type": "keyword"},
            }
        }
    }

    for index, mapping in [(FREELANCE_INDEX, freelance_mapping), (JOB_INDEX, job_mapping)]:
        if not es.indices.exists(index=index):
            es.indices.create(index=index, body=mapping)


@app.on_event("startup")
def startup():
    create_indices()


# ─── ENDPOINTS D'INDEXATION ────────────────────────────────────

@app.post("/index/freelance")
def index_freelance(doc: FreelanceDocument):
    """
    Indexer ou mettre à jour un profil freelance
    Appelé par Django après chaque modification de profil
    """
    es.index(index=FREELANCE_INDEX, id=doc.id, document=doc.dict())
    return {"indexed": True, "id": doc.id}


@app.post("/index/job")
def index_job(doc: JobDocument):
    """Indexer ou mettre à jour une mission"""
    es.index(index=JOB_INDEX, id=doc.id, document=doc.dict())
    return {"indexed": True, "id": doc.id}


@app.delete("/index/freelance/{freelance_id}")
def remove_freelance(freelance_id: int):
    es.delete(index=FREELANCE_INDEX, id=freelance_id, ignore=[404])
    return {"deleted": True}


@app.delete("/index/job/{job_id}")
def remove_job(job_id: int):
    es.delete(index=JOB_INDEX, id=job_id, ignore=[404])
    return {"deleted": True}


# ─── ENDPOINTS DE RECHERCHE ────────────────────────────────────

@app.get("/search/freelances", response_model=SearchResult)
def search_freelances(
    q:             Optional[str]   = Query(None, description="Texte libre"),
    skills:        Optional[str]   = Query(None, description="Compétences séparées par virgule"),
    city:          Optional[str]   = Query(None),
    max_rate:      Optional[float] = Query(None),
    min_rating:    Optional[float] = Query(None),
    available_only: bool           = Query(False),
    page:          int             = Query(1, ge=1),
    size:          int             = Query(12, ge=1, le=50),
):
    """
    GET /search/freelances?q=react&skills=Django,Python&city=Tunis&max_rate=50
    Recherche avancée de freelances avec filtres combinés
    """
    must    = []
    filters = []

    # Recherche texte
    if q:
        must.append({
            "multi_match": {
                "query":  q,
                "fields": ["full_name^2", "title^2", "bio", "skills"],
                "fuzziness": "AUTO",
            }
        })

    # Filtre compétences
    if skills:
        skill_list = [s.strip() for s in skills.split(",")]
        filters.append({"terms": {"skills": skill_list}})

    # Filtre ville
    if city:
        filters.append({"term": {"city": city}})

    # Filtre tarif max
    if max_rate:
        filters.append({"range": {"hourly_rate": {"lte": max_rate}}})

    # Filtre note min
    if min_rating:
        filters.append({"range": {"average_rating": {"gte": min_rating}}})

    # Filtre disponibilité
    if available_only:
        filters.append({"term": {"availability": True}})

    body = {
        "query": {
            "bool": {
                "must":   must or [{"match_all": {}}],
                "filter": filters,
            }
        },
        "sort": [
            {"_score": "desc"},
            {"average_rating": "desc"},
        ],
        "from": (page - 1) * size,
        "size": size,
    }

    result = es.search(index=FREELANCE_INDEX, body=body)
    hits   = result["hits"]

    return SearchResult(
        total   = hits["total"]["value"],
        results = [{"id": h["_id"], "score": h["_score"], **h["_source"]} for h in hits["hits"]],
        took_ms = result["took"],
    )


@app.get("/search/jobs", response_model=SearchResult)
def search_jobs(
    q:        Optional[str]   = Query(None),
    category: Optional[str]   = Query(None),
    skills:   Optional[str]   = Query(None),
    min_budget: Optional[float] = Query(None),
    max_budget: Optional[float] = Query(None),
    urgent_only: bool          = Query(False),
    page:     int              = Query(1, ge=1),
    size:     int              = Query(12, ge=1, le=50),
):
    """
    GET /search/jobs?q=react&category=dev&min_budget=500
    Recherche de missions
    """
    must    = []
    filters = [{"term": {"status": "open"}}]  # Uniquement les missions ouvertes

    if q:
        must.append({
            "multi_match": {
                "query":  q,
                "fields": ["title^3", "description", "skills^2"],
                "fuzziness": "AUTO",
            }
        })

    if category:
        filters.append({"term": {"category": category}})

    if skills:
        filters.append({"terms": {"skills": [s.strip() for s in skills.split(",")]}})

    if min_budget:
        filters.append({"range": {"budget_min": {"gte": min_budget}}})

    if max_budget:
        filters.append({"range": {"budget_min": {"lte": max_budget}}})

    if urgent_only:
        filters.append({"term": {"is_urgent": True}})

    body = {
        "query": {
            "bool": {
                "must":   must or [{"match_all": {}}],
                "filter": filters,
            }
        },
        "sort": [
            {"_score": "desc"},
            {"is_urgent": "desc"},
        ],
        "from": (page - 1) * size,
        "size": size,
    }

    result = es.search(index=JOB_INDEX, body=body)
    hits   = result["hits"]

    return SearchResult(
        total   = hits["total"]["value"],
        results = [{"id": h["_id"], "score": h["_score"], **h["_source"]} for h in hits["hits"]],
        took_ms = result["took"],
    )


@app.get("/search/suggest")
def autocomplete(q: str = Query(..., min_length=2)):
    """
    GET /search/suggest?q=rea
    Autocomplétion pour la barre de recherche
    """
    body = {
        "suggest": {
            "skill_suggest": {
                "prefix": q,
                "completion": {"field": "skills"},
            }
        }
    }
    result = es.search(index=FREELANCE_INDEX, body=body)
    options = result.get("suggest", {}).get("skill_suggest", [{}])[0].get("options", [])
    return {"suggestions": [o["text"] for o in options]}


@app.get("/health")
def health():
    return {"status": "ok", "service": "search-service", "elasticsearch": es.ping()}
"""
microservices/api_gateway/main.py
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
API GATEWAY — Point d'entrée unique
Route les requêtes vers les bons microservices
Gère : authentification, rate limiting, logging, CORS

Stack : FastAPI + httpx (client HTTP async)
"""

import httpx
import time
import os
from fastapi import FastAPI, Request, Response, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(
    title="SkillBridge — API Gateway",
    description="Point d'entrée unique pour tous les microservices",
    version="1.0.0",
)

# ─── CORS ──────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://skillbridge.tn"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True,
)

# ─── REGISTRE DES SERVICES ─────────────────────────────────────
SERVICES = {
    "backend":       os.getenv("BACKEND_URL",       "http://localhost:8000"),
    "notifications": os.getenv("NOTIFICATIONS_URL", "http://localhost:8001"),
    "search":        os.getenv("SEARCH_URL",        "http://localhost:8002"),
    "chat":          os.getenv("CHAT_URL",          "http://localhost:8003"),
}

# ─── TABLE DE ROUTAGE ──────────────────────────────────────────
# (prefix_path → service_name)
ROUTES = {
    "/api/users":        "backend",
    "/api/jobs":         "backend",
    "/api/applications": "backend",
    "/api/reviews":      "backend",
    "/api/payments":     "backend",
    "/api/auth":         "backend",
    "/notify":           "notifications",
    "/search":           "search",
    "/chat":             "chat",
}


def resolve_service(path: str) -> str | None:
    for prefix, service in ROUTES.items():
        if path.startswith(prefix):
            return service
    return None


# ─── MIDDLEWARE : LOGGING ───────────────────────────────────────
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    response   = await call_next(request)
    elapsed    = round((time.time() - start_time) * 1000, 2)
    print(f"[GATEWAY] {request.method} {request.url.path} → {response.status_code} ({elapsed}ms)")
    return response


# ─── MIDDLEWARE : RATE LIMITING SIMPLE ─────────────────────────
REQUEST_COUNTS: dict[str, list] = {}
RATE_LIMIT = 100  # max requêtes par minute par IP

@app.middleware("http")
async def rate_limit(request: Request, call_next):
    client_ip = request.client.host
    now = time.time()
    window = 60  # 1 minute

    if client_ip not in REQUEST_COUNTS:
        REQUEST_COUNTS[client_ip] = []

    # Supprimer les requêtes hors fenêtre
    REQUEST_COUNTS[client_ip] = [t for t in REQUEST_COUNTS[client_ip] if now - t < window]

    if len(REQUEST_COUNTS[client_ip]) >= RATE_LIMIT:
        return JSONResponse(
            status_code=429,
            content={"error": "Trop de requêtes. Veuillez patienter."}
        )

    REQUEST_COUNTS[client_ip].append(now)
    return await call_next(request)


# ─── PROXY PRINCIPAL ───────────────────────────────────────────
@app.api_route("/{full_path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def gateway_proxy(request: Request, full_path: str):
    """
    Point d'entrée universel — route vers le bon microservice
    """
    path = f"/{full_path}"
    service_name = resolve_service(path)

    if not service_name:
        raise HTTPException(status_code=404, detail=f"Route '{path}' introuvable dans le gateway.")

    base_url   = SERVICES[service_name]
    target_url = f"{base_url}{path}"

    # Transmettre les query params
    if request.query_params:
        target_url += f"?{request.query_params}"

    # Préparer les headers (transmettre Authorization)
    headers = dict(request.headers)
    headers.pop("host", None)

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            body = await request.body()
            response = await client.request(
                method=request.method,
                url=target_url,
                headers=headers,
                content=body,
            )
        return Response(
            content=response.content,
            status_code=response.status_code,
            headers=dict(response.headers),
            media_type=response.headers.get("content-type"),
        )

    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail=f"Service '{service_name}' indisponible."
        )
    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail=f"Service '{service_name}' timeout."
        )


# ─── HEALTH CHECK ──────────────────────────────────────────────
@app.get("/gateway/health")
async def gateway_health():
    """Vérifier l'état de tous les microservices"""
    results = {}
    async with httpx.AsyncClient(timeout=5.0) as client:
        for name, url in SERVICES.items():
            try:
                r = await client.get(f"{url}/health")
                results[name] = {"status": "up", "code": r.status_code}
            except Exception as e:
                results[name] = {"status": "down", "error": str(e)}
    return {
        "gateway": "up",
        "services": results,
        "timestamp": time.time(),
    }


@app.get("/gateway/routes")
def list_routes():
    """Lister toutes les routes configurées"""
    return {"routes": ROUTES, "services": list(SERVICES.keys())}
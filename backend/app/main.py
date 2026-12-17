from __future__ import annotations

import json
import logging
from contextlib import asynccontextmanager
from typing import Any, Optional

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .config import (
    ALLOWED_MODEL_ID,
    STAGE1_CLUSTER_DIM,
    STAGE1_CLUSTER_THRESHOLD,
    TRIANGULATION_DIVERGENCE_THRESHOLD,
    settings,
)
from .model_engine import Param2EmbeddingEngine
from .preprocessing import (
    enrich_query_with_clarifications,
    preprocess_query,
    split_passage_into_clauses,
)
from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ClustersResponse,
    ConflictsResponse,
    EvalMetricsResponse,
    HealthResponse,
    SourceRegistryEntry,
    SourcesResponse,
)
from .vector_math import (
    build_all_grievance_clusters,
    compute_corpus_conflicts,
    compute_eval_metrics,
    fit_pca_2d,
    stage2_retrieve_and_analyze,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("niyamsetu.api")


class AppState:
    def __init__(self) -> None:
        self.engine = Param2EmbeddingEngine()
        self.passages: list[dict[str, Any]] = []
        self.clauses: list[dict[str, Any]] = []
        self.grievances: list[dict[str, Any]] = []
        self.eval_queries: list[dict[str, Any]] = []
        self.sources_registry: list[dict[str, Any]] = []

        self.clause_vecs_2048: Optional[np.ndarray] = None
        self.grievance_vecs_2048: Optional[np.ndarray] = None
        self.eval_query_vecs_2048: Optional[np.ndarray] = None
        self.pca_mean: Optional[np.ndarray] = None
        self.pca_components: Optional[np.ndarray] = None
        self.cache_loaded: bool = False


state = AppState()


def load_datasets() -> None:
    """Load curated JSON datasets and split GR passages deterministically at sentence/purnaviram boundaries."""
    with open(settings.corpus_path, "r", encoding="utf-8") as f:
        state.passages = json.load(f)

    clauses: list[dict[str, Any]] = []
    for passage in state.passages:
        clauses.extend(split_passage_into_clauses(passage))
    state.clauses = clauses

    with open(settings.grievances_path, "r", encoding="utf-8") as f:
        state.grievances = json.load(f)

    with open(settings.eval_queries_path, "r", encoding="utf-8") as f:
        state.eval_queries = json.load(f)

    if settings.sources_registry_path.exists():
        with open(settings.sources_registry_path, "r", encoding="utf-8") as f:
            state.sources_registry = json.load(f)

    logger.info(
        "Loaded %d passages -> %d deterministic clauses, %d grievances, %d eval queries.",
        len(state.passages),
        len(state.clauses),
        len(state.grievances),
        len(state.eval_queries),
    )


def load_or_build_cache() -> None:
    """Load precomputed Param2-Embedding-1.4B vectors from embeddings_cache.npz, or compute if model is loaded."""
    if settings.cache_path.exists():
        try:
            npz = np.load(settings.cache_path, allow_pickle=False)
            c_vecs = np.asarray(npz["clause_vecs_2048"], dtype=np.float32)
            g_vecs = np.asarray(npz["grievance_vecs_2048"], dtype=np.float32)
            e_vecs = np.asarray(npz["eval_query_vecs_2048"], dtype=np.float32)
            pca_mean = np.asarray(npz["pca_mean"], dtype=np.float32)
            pca_components = np.asarray(npz["pca_components"], dtype=np.float32)

            if (
                c_vecs.shape[0] == len(state.clauses)
                and g_vecs.shape[0] == len(state.grievances)
                and e_vecs.shape[0] == len(state.eval_queries)
            ):
                state.clause_vecs_2048 = c_vecs
                state.grievance_vecs_2048 = g_vecs
                state.eval_query_vecs_2048 = e_vecs
                state.pca_mean = pca_mean
                state.pca_components = pca_components
                state.cache_loaded = True
                logger.info("Loaded precomputed Param2-Embedding-1.4B cache from %s", settings.cache_path)
                return
            logger.warning("Cache shape mismatch with JSON datasets; recomputation required.")
        except Exception as exc:
            logger.warning("Failed to read %s: %s", settings.cache_path, exc)

    if state.engine.loaded:
        logger.info("Building embeddings_cache.npz using %s...", ALLOWED_MODEL_ID)
        c_texts = [c["text"] for c in state.clauses]
        g_texts = [preprocess_query(g["text"]).normalized_query_for_embedding for g in state.grievances]
        e_texts = [preprocess_query(eq["query"]).normalized_query_for_embedding for eq in state.eval_queries]

        c_vecs, _ = state.engine.encode_passages(c_texts)
        g_vecs, _ = state.engine.encode_passages(g_texts)
        e_vecs, _ = state.engine.encode_queries(e_texts)
        pca_mean, pca_components = fit_pca_2d(c_vecs)

        np.savez_compressed(
            settings.cache_path,
            clause_vecs_2048=c_vecs,
            grievance_vecs_2048=g_vecs,
            eval_query_vecs_2048=e_vecs,
            pca_mean=pca_mean,
            pca_components=pca_components,
        )
        state.clause_vecs_2048 = c_vecs
        state.grievance_vecs_2048 = g_vecs
        state.eval_query_vecs_2048 = e_vecs
        state.pca_mean = pca_mean
        state.pca_components = pca_components
        state.cache_loaded = True
        logger.info("Saved %s successfully.", settings.cache_path)


@asynccontextmanager
async def lifespan(_: FastAPI):
    load_datasets()
    state.engine.initialize()
    load_or_build_cache()
    yield


app = FastAPI(
    title="NiyamSetu API — BharatGen Embeddathon 2026",
    description=(
        "Multilingual Civic Policy & Grievance Intelligence powered exclusively by "
        f"{ALLOWED_MODEL_ID} with zero secondary AI/ML models."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _require_cache() -> None:
    if (
        not state.cache_loaded
        or state.clause_vecs_2048 is None
        or state.grievance_vecs_2048 is None
        or state.eval_query_vecs_2048 is None
        or state.pca_mean is None
        or state.pca_components is None
    ):
        raise HTTPException(
            status_code=503,
            detail=(
                "embeddings_cache.npz is not built yet. Set HF_TOKEN (or PARAM_API_BASE_URL) in "
                "backend/.env and run `python precompute_embeddings.py` to generate vectors using "
                f"{ALLOWED_MODEL_ID}."
            ),
        )


@app.get("/api/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    setup_hint = None
    if not state.engine.loaded or not state.cache_loaded:
        setup_hint = (
            state.engine.load_error
            or f"Run `python precompute_embeddings.py` with HF_TOKEN or PARAM_API_BASE_URL configured for {ALLOWED_MODEL_ID}."
        )
    return HealthResponse(
        status="ok" if (state.engine.loaded and state.cache_loaded) else "degraded",
        model_id=ALLOWED_MODEL_ID,
        zero_secondary_models=True,
        embedding_backend=state.engine.backend_mode,
        model_loaded=state.engine.loaded,
        cache_loaded=state.cache_loaded,
        corpus_passages_count=len(state.passages),
        corpus_clauses_count=len(state.clauses),
        grievances_count=len(state.grievances),
        eval_queries_count=len(state.eval_queries),
        setup_hint=setup_hint,
    )


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze_query(payload: AnalyzeRequest) -> AnalyzeResponse:
    _require_cache()
    if not state.engine.loaded:
        raise HTTPException(
            status_code=503,
            detail=(
                f"{ALLOWED_MODEL_ID} is not loaded for live query embedding. "
                f"Reason: {state.engine.load_error or 'Missing HF_TOKEN or PARAM_API_BASE_URL'}"
            ),
        )

    enriched_query, cleaned_clarifications = enrich_query_with_clarifications(
        payload.query, payload.clarifications
    )
    prep = preprocess_query(enriched_query)
    q_vecs, embed_ms = state.engine.encode_queries([prep.normalized_query_for_embedding])
    query_vec_2048 = q_vecs[0]

    assert state.clause_vecs_2048 is not None
    assert state.grievance_vecs_2048 is not None
    assert state.pca_mean is not None
    assert state.pca_components is not None

    result = stage2_retrieve_and_analyze(
        query_vec_2048=query_vec_2048,
        preprocessing=prep,
        clause_vecs_2048=state.clause_vecs_2048,
        clauses=state.clauses,
        grievance_vecs_2048=state.grievance_vecs_2048,
        grievances=state.grievances,
        pca_mean=state.pca_mean,
        pca_components=state.pca_components,
        active_dim=payload.dimension,
        top_k=payload.top_k,
        embed_latency_ms=embed_ms,
        applied_clarifications=cleaned_clarifications,
    )
    return AnalyzeResponse(**result)


@app.get("/api/clusters", response_model=ClustersResponse)
def get_clusters() -> ClustersResponse:
    _require_cache()
    assert state.grievance_vecs_2048 is not None
    clusters = build_all_grievance_clusters(
        state.grievance_vecs_2048,
        state.grievances,
        threshold=STAGE1_CLUSTER_THRESHOLD,
    )
    total_g = len(state.grievances)
    total_c = len(clusters)
    dedup_pct = round(((total_g - total_c) / max(total_g, 1)) * 100.0, 1)
    return ClustersResponse(
        model_id=ALLOWED_MODEL_ID,
        clustering_dim=STAGE1_CLUSTER_DIM,
        similarity_threshold=STAGE1_CLUSTER_THRESHOLD,
        total_grievances=total_g,
        total_clusters=total_c,
        overall_dedup_reduction_pct=dedup_pct,
        clusters=clusters,
    )


@app.get("/api/conflicts", response_model=ConflictsResponse)
def get_conflicts() -> ConflictsResponse:
    _require_cache()
    assert state.clause_vecs_2048 is not None
    conflicts = compute_corpus_conflicts(
        state.clause_vecs_2048,
        state.clauses,
        conflict_threshold=TRIANGULATION_DIVERGENCE_THRESHOLD,
    )
    return ConflictsResponse(
        model_id=ALLOWED_MODEL_ID,
        divergence_threshold=TRIANGULATION_DIVERGENCE_THRESHOLD,
        total_clauses_indexed=len(state.clauses),
        conflicts=conflicts,
    )


@app.get("/api/sources", response_model=SourcesResponse)
def get_sources() -> SourcesResponse:
    return SourcesResponse(
        total_databases=len(state.sources_registry),
        total_passages=len(state.passages),
        total_clauses=len(state.clauses),
        sources=[SourceRegistryEntry(**item) for item in state.sources_registry],
    )


@app.get("/api/eval-metrics", response_model=EvalMetricsResponse)
def get_eval_metrics() -> EvalMetricsResponse:
    _require_cache()
    assert state.eval_query_vecs_2048 is not None
    assert state.clause_vecs_2048 is not None
    assert state.grievance_vecs_2048 is not None
    return compute_eval_metrics(
        eval_queries=state.eval_queries,
        eval_query_vecs_2048=state.eval_query_vecs_2048,
        clause_vecs_2048=state.clause_vecs_2048,
        clauses=state.clauses,
        grievance_vecs_2048=state.grievance_vecs_2048,
        grievances=state.grievances,
    )

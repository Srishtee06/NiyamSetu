"""
Precompute 2048-d Matryoshka embeddings and deterministic 2D PCA basis
exclusively using bharatgenai/Param2-Embedding-1.4B.

Usage:
    python precompute_embeddings.py
"""
from __future__ import annotations

import json
import sys
import time

import numpy as np

from app.config import ALLOWED_MODEL_ID, settings
from app.model_engine import Param2EmbeddingEngine
from app.preprocessing import preprocess_query, split_passage_into_clauses
from app.vector_math import fit_pca_2d


def main() -> int:
    print(f"[NiyamSetu] Initializing exclusive model: {ALLOWED_MODEL_ID}")
    engine = Param2EmbeddingEngine()
    if not engine.initialize():
        print(f"[ERROR] Could not initialize {ALLOWED_MODEL_ID}: {engine.load_error}")
        print("Ensure HF_TOKEN (or PARAM_API_BASE_URL + PARAM_API_KEY) is set in backend/.env.")
        return 1

    with open(settings.corpus_path, "r", encoding="utf-8") as f:
        passages = json.load(f)
    clauses = []
    for p in passages:
        clauses.extend(split_passage_into_clauses(p))

    with open(settings.grievances_path, "r", encoding="utf-8") as f:
        grievances = json.load(f)

    with open(settings.eval_queries_path, "r", encoding="utf-8") as f:
        eval_queries = json.load(f)

    print(
        f"[NiyamSetu] Loaded {len(passages)} passages ({len(clauses)} clauses), "
        f"{len(grievances)} grievances, {len(eval_queries)} eval queries."
    )

    t0 = time.perf_counter()
    clause_texts = [c["text"] for c in clauses]
    clause_vecs_2048, c_ms = engine.encode_passages(clause_texts)
    print(f"[NiyamSetu] Embedded {len(clauses)} clauses at 2048-d in {c_ms:.1f} ms")

    grievance_texts = [
        preprocess_query(g["text"]).normalized_query_for_embedding for g in grievances
    ]
    grievance_vecs_2048, g_ms = engine.encode_passages(grievance_texts)
    print(f"[NiyamSetu] Embedded {len(grievances)} grievances at 2048-d in {g_ms:.1f} ms")

    eval_texts = [
        preprocess_query(eq["query"]).normalized_query_for_embedding for eq in eval_queries
    ]
    eval_query_vecs_2048, e_ms = engine.encode_queries(eval_texts)
    print(f"[NiyamSetu] Embedded {len(eval_queries)} eval queries at 2048-d in {e_ms:.1f} ms")

    pca_mean, pca_components = fit_pca_2d(clause_vecs_2048)

    np.savez_compressed(
        settings.cache_path,
        clause_vecs_2048=clause_vecs_2048,
        grievance_vecs_2048=grievance_vecs_2048,
        eval_query_vecs_2048=eval_query_vecs_2048,
        pca_mean=pca_mean,
        pca_components=pca_components,
    )
    total_s = time.perf_counter() - t0
    print(f"[NiyamSetu] Saved {settings.cache_path} in {total_s:.2f}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())

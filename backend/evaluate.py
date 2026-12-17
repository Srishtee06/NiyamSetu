"""
Standalone evaluation script for the 30-query multilingual civic benchmark.
Computes Recall@1, Recall@3, MRR, 256d Cluster Purity, Exception Trap Detection,
and 256d vs 512d vs 2048d retrieval latencies from embeddings_cache.npz.
"""
from __future__ import annotations

import json
import sys

import numpy as np

from app.config import ALLOWED_MODEL_ID, settings
from app.preprocessing import split_passage_into_clauses
from app.vector_math import compute_eval_metrics


def main() -> int:
    if not settings.cache_path.exists():
        print(f"[ERROR] {settings.cache_path} not found. Run `python precompute_embeddings.py` first.")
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

    npz = np.load(settings.cache_path, allow_pickle=False)
    metrics = compute_eval_metrics(
        eval_queries=eval_queries,
        eval_query_vecs_2048=np.asarray(npz["eval_query_vecs_2048"], dtype=np.float32),
        clause_vecs_2048=np.asarray(npz["clause_vecs_2048"], dtype=np.float32),
        clauses=clauses,
        grievance_vecs_2048=np.asarray(npz["grievance_vecs_2048"], dtype=np.float32),
        grievances=grievances,
    )

    print(f"=== NiyamSetu Evaluation Report ({ALLOWED_MODEL_ID}) ===")
    print(f"Queries: {metrics.eval_queries_count} | Clauses: {metrics.corpus_clauses_count} | Grievances: {metrics.grievances_count}")
    print(f"Recall@1 (2048d):            {metrics.recall_at_1:.4f}")
    print(f"Recall@3 (2048d):            {metrics.recall_at_3:.4f}")
    print(f"MRR (2048d):                 {metrics.mrr:.4f}")
    print(f"Cluster Purity (256d):       {metrics.cluster_purity_256d:.4f}")
    print(f"Exception Trap Detection:    {metrics.exception_trap_detection_rate:.4f}")
    print("\n--- Matryoshka Dimension Breakdown ---")
    for b in metrics.dimension_benchmarks:
        print(
            f"  {b.dim:4d}d | R@1={b.recall_at_1:.4f} | R@3={b.recall_at_3:.4f} | "
            f"MRR={b.mrr:.4f} | Latency={b.avg_retrieval_latency_ms:.3f}ms | Retention={b.score_retention_pct:.1f}%"
        )
    print("\n--- Per-Language Recall@3 ---")
    for lang, val in metrics.per_language_recall_at_3.items():
        print(f"  {lang:10s}: {val:.4f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

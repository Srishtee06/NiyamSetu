"""
Compare bharatgenai/Param2-Embedding-1.4B against a deterministic Simple Keyword
Search baseline (normalized token-overlap / IDF-weighted lexical matching) on:
  1. The 30-query multilingual civic evaluation set (data/queries_eval.json)
  2. All 22 Scheduled Languages of India (from test_22_languages.py)

Outputs:
  - ../EVALUATION_RESULTS.md
  - data/eval_comparison_report.json
"""
from __future__ import annotations

import json
import math
import re
import unicodedata
from collections import Counter
from pathlib import Path

import numpy as np

from app.config import ALLOWED_MODEL_ID, settings
from app.model_engine import Param2EmbeddingEngine, slice_matryoshka
from app.preprocessing import preprocess_query, split_passage_into_clauses
from app.vector_math import compute_eval_metrics
from test_22_languages import EXPECTED_SCHEME, LANGUAGES_22

ROOT_DIR = Path(__file__).resolve().parent.parent


def _tokenize_lexical(text: str) -> list[str]:
    nfc = unicodedata.normalize("NFC", text).lower()
    return re.findall(r"[\w\u0900-\u0DFF\u1C50-\u1C7F\uABC0-\uABFF\u0600-\u077F]{2,}", nfc)


def build_idf(docs_tokens: list[list[str]]) -> dict[str, float]:
    n_docs = len(docs_tokens)
    df: Counter[str] = Counter()
    for toks in docs_tokens:
        for t in set(toks):
            df[t] += 1
    return {
        term: math.log((n_docs + 1) / (freq + 1)) + 1.0
        for term, freq in df.items()
    }


def keyword_score(query_toks: list[str], doc_toks: list[str], idf: dict[str, float]) -> float:
    if not query_toks or not doc_toks:
        return 0.0
    doc_counts = Counter(doc_toks)
    q_set = set(query_toks)
    overlap_weight = sum(idf.get(t, 1.0) * min(doc_counts[t], 2) for t in q_set if t in doc_counts)
    norm = math.sqrt(len(q_set) * max(len(doc_toks), 1))
    return overlap_weight / max(norm, 1e-6)


def main() -> None:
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
    clause_vecs_2048 = np.asarray(npz["clause_vecs_2048"], dtype=np.float32)
    grievance_vecs_2048 = np.asarray(npz["grievance_vecs_2048"], dtype=np.float32)
    eval_query_vecs_2048 = np.asarray(npz["eval_query_vecs_2048"], dtype=np.float32)

    # 1. Param2-Embedding-1.4B 30-query metrics
    param_metrics = compute_eval_metrics(
        eval_queries=eval_queries,
        eval_query_vecs_2048=eval_query_vecs_2048,
        clause_vecs_2048=clause_vecs_2048,
        clauses=clauses,
        grievance_vecs_2048=grievance_vecs_2048,
        grievances=grievances,
    )

    # 2. Keyword search baseline on the same 30 queries
    clause_tokens = [_tokenize_lexical(c["text"] + " " + c["scheme"]) for c in clauses]
    idf = build_idf(clause_tokens)

    kw_r1, kw_r3, kw_mrr = 0, 0, 0.0
    detailed_30: list[dict] = []

    c_2048 = slice_matryoshka(clause_vecs_2048, 2048)
    q_2048 = slice_matryoshka(eval_query_vecs_2048, 2048)

    for idx, eq in enumerate(eval_queries):
        # Param2 top-3 passages + top-1 clause
        p_sims = c_2048 @ q_2048[idx]
        p_order = np.argsort(-p_sims)
        top1_clause = clauses[int(p_order[0])]
        top1_score = float(p_sims[int(p_order[0])])

        # Keyword search top-3 passages
        q_toks = _tokenize_lexical(eq["query"])
        k_scores = [keyword_score(q_toks, ct, idf) for ct in clause_tokens]
        k_order = sorted(range(len(clauses)), key=lambda i: -k_scores[i])

        seen_kw_passages: list[str] = []
        for ci in k_order:
            if k_scores[ci] <= 0.0:
                break
            pid = clauses[ci]["passage_id"]
            if pid not in seen_kw_passages:
                seen_kw_passages.append(pid)
            if len(seen_kw_passages) >= 5:
                break

        expected = set(eq["expected_passage_ids"])
        kw_hit1 = bool(seen_kw_passages) and seen_kw_passages[0] in expected
        kw_hit3 = any(pid in expected for pid in seen_kw_passages[:3])
        kw_rr = 0.0
        for rank_pos, pid in enumerate(seen_kw_passages, start=1):
            if pid in expected:
                kw_rr = 1.0 / rank_pos
                break

        kw_r1 += int(kw_hit1)
        kw_r3 += int(kw_hit3)
        kw_mrr += kw_rr

        pm_res = param_metrics.sample_results[idx]
        detailed_30.append(
            {
                "query_id": eq["query_id"],
                "language": eq["language"],
                "query": eq["query"],
                "expected_passage_ids": eq["expected_passage_ids"],
                "param2_top1_passage": pm_res.top1_passage_id,
                "param2_top1_clause": top1_clause["clause_id"],
                "param2_top1_text": top1_clause["text"][:140] + ("..." if len(top1_clause["text"]) > 140 else ""),
                "param2_top1_cosine": round(top1_score, 4),
                "param2_top3_passages": pm_res.top3_passage_ids,
                "param2_hit_at_1": pm_res.hit_at_1,
                "param2_hit_at_3": pm_res.hit_at_3,
                "keyword_top1_passage": seen_kw_passages[0] if seen_kw_passages else "NONE",
                "keyword_hit_at_1": kw_hit1,
                "keyword_hit_at_3": kw_hit3,
            }
        )

    n30 = len(eval_queries)
    kw_r1_rate = round(kw_r1 / n30, 4)
    kw_r3_rate = round(kw_r3 / n30, 4)
    kw_mrr_rate = round(kw_mrr / n30, 4)

    # 3. Run 22-language comparison (Param2-Embedding-1.4B vs Keyword Search)
    engine = Param2EmbeddingEngine()
    engine.initialize()
    lang_texts = [preprocess_query(q).normalized_query_for_embedding for _, _, q in LANGUAGES_22]
    lang_vecs, _ = engine.encode_queries(lang_texts)
    lang_vecs_2048 = slice_matryoshka(lang_vecs, 2048)

    lang_rows: list[dict] = []
    pm22_r1 = 0
    pm22_r3 = 0
    kw22_r1 = 0
    kw22_r3 = 0

    for i, (num, lang_name, q_text) in enumerate(LANGUAGES_22):
        sims = c_2048 @ lang_vecs_2048[i]
        order = np.argsort(-sims)
        top1_cl = clauses[int(order[0])]
        pm_h1 = top1_cl["scheme"] == EXPECTED_SCHEME
        pm_h3 = any(clauses[int(ci)]["scheme"] == EXPECTED_SCHEME for ci in order[:3])
        pm22_r1 += int(pm_h1)
        pm22_r3 += int(pm_h3)

        qt = _tokenize_lexical(q_text)
        ks = [keyword_score(qt, ct, idf) for ct in clause_tokens]
        k_ord = sorted(range(len(clauses)), key=lambda idx_c: -ks[idx_c])
        kw_best_score = ks[k_ord[0]]
        kw_top1_cl = clauses[k_ord[0]] if kw_best_score > 0 else None
        kw_h1 = bool(kw_top1_cl and kw_top1_cl["scheme"] == EXPECTED_SCHEME)
        kw_h3 = any(
            ks[ci] > 0 and clauses[ci]["scheme"] == EXPECTED_SCHEME for ci in k_ord[:3]
        )
        kw22_r1 += int(kw_h1)
        kw22_r3 += int(kw_h3)

        lang_rows.append(
            {
                "num": num,
                "language": lang_name,
                "query": q_text,
                "param2_top1_clause": top1_cl["clause_id"],
                "param2_top1_scheme": top1_cl["scheme"],
                "param2_cosine": round(float(sims[int(order[0])]), 4),
                "param2_pass": pm_h1,
                "keyword_top1_clause": kw_top1_cl["clause_id"] if kw_top1_cl else "NONE (0 lexical overlap)",
                "keyword_pass": kw_h1,
            }
        )

    # Save structured JSON report
    json_report = {
        "model_id": ALLOWED_MODEL_ID,
        "benchmark_30_queries": {
            "param2_2048d": {
                "recall_at_1": param_metrics.recall_at_1,
                "recall_at_3": param_metrics.recall_at_3,
                "mrr": param_metrics.mrr,
                "cluster_purity_256d": param_metrics.cluster_purity_256d,
                "exception_trap_detection_rate": param_metrics.exception_trap_detection_rate,
            },
            "keyword_baseline": {
                "recall_at_1": kw_r1_rate,
                "recall_at_3": kw_r3_rate,
                "mrr": kw_mrr_rate,
            },
            "per_query_results": detailed_30,
        },
        "benchmark_22_languages": {
            "param2_top1_accuracy": round(pm22_r1 / len(LANGUAGES_22), 4),
            "param2_top3_accuracy": round(pm22_r3 / len(LANGUAGES_22), 4),
            "keyword_top1_accuracy": round(kw22_r1 / len(LANGUAGES_22), 4),
            "keyword_top3_accuracy": round(kw22_r3 / len(LANGUAGES_22), 4),
            "per_language_results": lang_rows,
        },
    }
    out_json = settings.corpus_path.parent / "eval_comparison_report.json"
    out_json.write_text(json.dumps(json_report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Build Markdown report EVALUATION_RESULTS.md
    lines: list[str] = [
        "# NiyamSetu Evaluation Results & Keyword Search Comparison",
        "",
        f"**Exclusive AI Model:** `{ALLOWED_MODEL_ID}`  ",
        f"**Corpus Size:** `{len(passages)}` official passages → `{len(clauses)}` sentence-split clauses (Marathi, Hindi, English)  ",
        f"**Grievance Database:** `{len(grievances)}` multilingual citizen complaints across `6` clusters  ",
        "",
        "---",
        "",
        "## 1. Summary: `Param2-Embedding-1.4B` vs. Simple Keyword Search (TF-IDF Lexical Baseline)",
        "",
        "### A. 30-Query Multilingual Evaluation Set (`backend/data/queries_eval.json`)",
        "| Metric | `Param2-Embedding-1.4B` (2048d) | `Param2-Embedding-1.4B` (256d) | Simple Keyword Search | Delta (Param2 vs Keyword) |",
        "| :--- | :---: | :---: | :---: | :---: |",
        f"| **Recall@1** | **{param_metrics.recall_at_1 * 100:.1f}%** ({int(round(param_metrics.recall_at_1 * n30))}/{n30}) | **{param_metrics.dimension_benchmarks[0].recall_at_1 * 100:.1f}%** | {kw_r1_rate * 100:.1f}% ({kw_r1}/{n30}) | **+{(param_metrics.recall_at_1 - kw_r1_rate) * 100:.1f} pts** |",
        f"| **Recall@3** | **{param_metrics.recall_at_3 * 100:.1f}%** ({int(round(param_metrics.recall_at_3 * n30))}/{n30}) | **{param_metrics.dimension_benchmarks[0].recall_at_3 * 100:.1f}%** | {kw_r3_rate * 100:.1f}% ({kw_r3}/{n30}) | **+{(param_metrics.recall_at_3 - kw_r3_rate) * 100:.1f} pts** |",
        f"| **MRR** | **{param_metrics.mrr:.4f}** | **{param_metrics.dimension_benchmarks[0].mrr:.4f}** | {kw_mrr_rate:.4f} | **+{param_metrics.mrr - kw_mrr_rate:.4f}** |",
        f"| **256d Cluster Purity** | — | **{param_metrics.cluster_purity_256d * 100:.2f}%** | N/A (lexical fail across scripts) | — |",
        "",
        "### B. All 22 Scheduled Languages of India (Zero-Shot Cross-Lingual Test)",
        "| Metric | `Param2-Embedding-1.4B` | Simple Keyword Search |",
        "| :--- | :---: | :---: |",
        f"| **Top-1 Scheme Accuracy** | **{pm22_r1}/22 ({(pm22_r1 / 22) * 100:.1f}%)** | {kw22_r1}/22 ({(kw22_r1 / 22) * 100:.1f}%) |",
        f"| **Top-3 Scheme Recall@3** | **{pm22_r3}/22 ({(pm22_r3 / 22) * 100:.1f}%)** | {kw22_r3}/22 ({(kw22_r3 / 22) * 100:.1f}%) |",
        "",
        "> **Why Simple Keyword Search Fails:** Our official GR & charter corpus is written in Marathi, Hindi, and English. When a citizen queries in Tamil, Telugu, Kannada, Malayalam, Bengali, Assamese, Gujarati, Punjabi, Odia, Santali, Meitei, Urdu, Kashmiri, or Sindhi—or even asks in English about a Marathi GR—lexical keyword overlap drops to zero (`0` shared tokens across scripts), whereas `Param2-Embedding-1.4B` maps all 22 scripts into one unified semantic vector space.",
        "",
        "---",
        "",
        "## 2. All 30 Test Queries: What NiyamSetu Returned vs. Ground Truth & Keyword Baseline",
        "",
        "| ID | Lang | Test Query | Expected Passage(s) | Param2 Top-1 Returned (Cosine) | Param2 R@1 / R@3 | Keyword Top-1 | Keyword R@3 |",
        "| :--- | :--- | :--- | :--- | :--- | :---: | :--- | :---: |",
    ]

    for row in detailed_30:
        exp_str = ", ".join(row["expected_passage_ids"])
        p_status = f"{'PASS' if row['param2_hit_at_1'] else 'MISS'} / {'PASS' if row['param2_hit_at_3'] else 'MISS'}"
        k_status = "PASS" if row["keyword_hit_at_3"] else "MISS"
        q_clean = row["query"].replace("|", "/")
        lines.append(
            f"| {row['query_id']} | {row['language']} | {q_clean} | `{exp_str}` | "
            f"`{row['param2_top1_passage']}` ({row['param2_top1_cosine']:.3f}) | {p_status} | "
            f"`{row['keyword_top1_passage']}` | {k_status} |"
        )

    lines.extend(
        [
            "",
            "---",
            "",
            "## 3. All 22 Scheduled Languages Test Queries & Results",
            "",
            "Target ground-truth scheme: `Municipal Water Supply & Civic Grievance Charter` (`WAT-HI-05-C1` / `WAT-EN-01` / `WAT-MR-03`).",
            "",
            "| # | Language | Native Script Query | Param2 Top-1 Clause (Cosine) | Param2 Pass | Keyword Top-1 | Keyword Pass |",
            "| :- | :--- | :--- | :--- | :---: | :--- | :---: |",
        ]
    )

    for lr in lang_rows:
        q_clean = lr["query"].replace("|", "/")
        lines.append(
            f"| {lr['num']} | {lr['language']} | {q_clean} | "
            f"`{lr['param2_top1_clause']}` ({lr['param2_cosine']:.3f}) | "
            f"{'PASS' if lr['param2_pass'] else 'MISS'} | "
            f"`{lr['keyword_top1_clause']}` | {'PASS' if lr['keyword_pass'] else 'MISS'} |"
        )

    out_md = ROOT_DIR / "EVALUATION_RESULTS.md"
    out_md.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {out_md} and {out_json}")
    print(
        f"30-Query -> Param2 R@1={param_metrics.recall_at_1:.4f}, R@3={param_metrics.recall_at_3:.4f}, MRR={param_metrics.mrr:.4f} | "
        f"Keyword R@1={kw_r1_rate:.4f}, R@3={kw_r3_rate:.4f}, MRR={kw_mrr_rate:.4f}"
    )
    print(
        f"22-Lang  -> Param2 Top1={pm22_r1}/22, Top3={pm22_r3}/22 | "
        f"Keyword Top1={kw22_r1}/22, Top3={kw22_r3}/22"
    )


if __name__ == "__main__":
    main()

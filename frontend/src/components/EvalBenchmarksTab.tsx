"use client";

import React, { useState } from "react";
import { BarChart3, CheckCircle2, Upload, XCircle } from "lucide-react";
import type { EvalMetricsResponse, ImportedMetricRow } from "@/lib/types";

interface EvalBenchmarksTabProps {
  data: EvalMetricsResponse | null;
  loading: boolean;
  error: string | null;
}

export default function EvalBenchmarksTab({
  data,
  loading,
  error,
}: EvalBenchmarksTabProps) {
  const [importedMetrics, setImportedMetrics] = useState<ImportedMetricRow[]>([]);
  const [importError, setImportError] = useState<string>("");
  const [importFilename, setImportFilename] = useState<string>("");

  async function handleImportJson(file: File) {
    try {
      const raw: unknown = JSON.parse(await file.text());
      if (
        !Array.isArray(raw) ||
        !raw.length ||
        !raw.every(
          (m) =>
            m &&
            typeof m === "object" &&
            Number.isInteger((m as ImportedMetricRow).dimensions) &&
            (m as ImportedMetricRow).dimensions > 0 &&
            Number.isInteger((m as ImportedMetricRow).queries) &&
            (m as ImportedMetricRow).queries > 0 &&
            (["recall_at_1", "recall_at_3", "mrr"] as const).every(
              (k) =>
                typeof (m as Record<string, unknown>)[k] === "number" &&
                Number.isFinite((m as Record<string, number>)[k]) &&
                (m as Record<string, number>)[k] >= 0 &&
                (m as Record<string, number>)[k] <= 1
            ) &&
            ((m as ImportedMetricRow).cluster_purity == null ||
              (typeof (m as ImportedMetricRow).cluster_purity === "number" &&
                Number.isFinite((m as ImportedMetricRow).cluster_purity) &&
                ((m as ImportedMetricRow).cluster_purity as number) >= 0 &&
                ((m as ImportedMetricRow).cluster_purity as number) <= 1)) &&
            ((m as ImportedMetricRow).latency_ms == null ||
              (typeof (m as ImportedMetricRow).latency_ms === "number" &&
                Number.isFinite((m as ImportedMetricRow).latency_ms) &&
                ((m as ImportedMetricRow).latency_ms as number) >= 0))
        )
      ) {
        throw new Error(
          "Expected a JSON array of valid metric objects ({dimensions, queries, recall_at_1, recall_at_3, mrr, cluster_purity?, latency_ms?})."
        );
      }
      setImportedMetrics(raw as ImportedMetricRow[]);
      setImportFilename(file.name);
      setImportError("");
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Invalid JSON file");
    }
  }

  if (loading) {
    return (
      <div className="card-surface rounded-2xl p-8 text-center text-sm text-[#64748B]">
        Computing Recall@1, Recall@3, MRR, Cluster Purity, and Matryoshka latency metrics...
      </div>
    );
  }

  const kpis = data
    ? [
        { label: "Recall@1 (2048d)", value: `${(data.recall_at_1 * 100).toFixed(1)}%` },
        { label: "Recall@3 (2048d)", value: `${(data.recall_at_3 * 100).toFixed(1)}%` },
        { label: "MRR (2048d)", value: data.mrr.toFixed(3) },
        {
          label: "Cluster Purity (256d)",
          value: `${(data.cluster_purity_256d * 100).toFixed(1)}%`,
        },
        {
          label: "Exception Trap Rate",
          value: `${(data.exception_trap_detection_rate * 100).toFixed(1)}%`,
        },
      ]
    : null;

  const fallbackRows: Partial<ImportedMetricRow>[] = importedMetrics.length
    ? importedMetrics
    : [256, 512, 2048].map((dimensions) => ({
        dimensions,
        queries: 0,
      }));

  return (
    <div className="space-y-5">
      {/* Header + Import Benchmark JSON */}
      <div className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="eyebrow-mono font-semibold text-[#1E3A8A]">
              LIVE VECTOR BENCHMARK • {data ? `${data.eval_queries_count} MULTILINGUAL QUERIES` : "IMPORT OR RUN LIVE EVAL"}
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#0F172A]">
              Param2-Embedding-1.4B — Civic Retrieval &amp; Matryoshka Evaluation
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              {importFilename
                ? `Imported (not independently verified): ${importFilename}`
                : data
                ? `Measured directly on ${data.eval_queries_count} queries against ${data.corpus_clauses_count} clauses.`
                : error || "Awaiting measured embeddings_cache.npz or imported benchmark JSON. No scores invented."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#1E3A8A] hover:bg-blue-50/70 transition">
              <Upload className="h-3.5 w-3.5" />
              <span>Import benchmark JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files?.[0]) void handleImportJson(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <BarChart3 className="h-5 w-5 text-[#1E3A8A]" />
          </div>
        </div>

        {importError && (
          <p role="alert" className="mb-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {importError}
          </p>
        )}

        {kpis && !importedMetrics.length && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <div className="mono text-[10px] uppercase text-[#64748B]">
                  {kpi.label}
                </div>
                <div className="mt-1 mono text-2xl font-bold text-[#0F172A]">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Imported or Awaiting Table when live eval isn't loaded or JSON was imported */}
        {(!data || importedMetrics.length > 0) && (
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#E2E8F0]">
            <table className="w-full min-w-[650px] text-left text-xs">
              <thead className="bg-[#F8FAFC] mono text-[10px] uppercase text-[#64748B]">
                <tr>
                  <th className="px-3 py-2.5">Dimensions</th>
                  <th className="px-3 py-2.5">Queries</th>
                  <th className="px-3 py-2.5">Recall@1</th>
                  <th className="px-3 py-2.5">Recall@3</th>
                  <th className="px-3 py-2.5">MRR</th>
                  <th className="px-3 py-2.5">Cluster Purity</th>
                  <th className="px-3 py-2.5">Latency (ms)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 mono text-[11px]">
                {fallbackRows.map((m, i) => (
                  <tr key={i} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-2.5 font-bold text-[#1E3A8A]">
                      {m.dimensions}d
                    </td>
                    <td className="px-3 py-2.5">{m.queries || "—"}</td>
                    <td className="px-3 py-2.5">
                      {typeof m.recall_at_1 === "number"
                        ? m.recall_at_1.toFixed(3)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      {typeof m.recall_at_3 === "number"
                        ? m.recall_at_3.toFixed(3)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      {typeof m.mrr === "number" ? m.mrr.toFixed(3) : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      {typeof m.cluster_purity === "number"
                        ? m.cluster_purity.toFixed(3)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      {typeof m.latency_ms === "number"
                        ? m.latency_ms.toFixed(1)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Matryoshka Ablation + Per-Language Recall when backend cache is loaded */}
      {data && !importedMetrics.length && (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card-surface rounded-2xl p-5">
              <span className="eyebrow-mono font-semibold text-[#1E3A8A]">
                MATRYOSHKA ABLATION (256D VS 512D VS 2048D)
              </span>
              <h3 className="mt-1 mb-3 text-base font-bold text-[#0F172A]">
                Accuracy vs. Vector Retrieval Latency
              </h3>

              <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] mono text-[10px] uppercase text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2.5">Dim</th>
                      <th className="px-3 py-2.5">Recall@1</th>
                      <th className="px-3 py-2.5">Recall@3</th>
                      <th className="px-3 py-2.5">MRR</th>
                      <th className="px-3 py-2.5">Latency</th>
                      <th className="px-3 py-2.5">Retention</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 mono text-[11px]">
                    {data.dimension_benchmarks.map((row) => (
                      <tr key={row.dim} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2.5 font-bold text-[#1E3A8A]">
                          {row.dim}d
                        </td>
                        <td className="px-3 py-2.5">
                          {(row.recall_at_1 * 100).toFixed(1)}%
                        </td>
                        <td className="px-3 py-2.5">
                          {(row.recall_at_3 * 100).toFixed(1)}%
                        </td>
                        <td className="px-3 py-2.5">{row.mrr.toFixed(3)}</td>
                        <td className="px-3 py-2.5">
                          {row.avg_retrieval_latency_ms.toFixed(3)} ms
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-700">
                          {row.score_retention_pct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-surface rounded-2xl p-5">
              <span className="eyebrow-mono font-semibold text-[#B45309]">
                CROSS-LINGUAL PARITY
              </span>
              <h3 className="mt-1 mb-4 text-base font-bold text-[#0F172A]">
                Per-Language Recall@3 Breakdown
              </h3>
              <div className="space-y-3">
                {Object.entries(data.per_language_recall_at_3).map(([lang, score]) => {
                  const pct = Math.round(score * 100);
                  return (
                    <div key={lang} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#0F172A]">{lang}</span>
                        <span className="mono text-[#1E3A8A]">{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#1E3A8A] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card-surface rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <span className="eyebrow-mono font-semibold text-[#1E3A8A]">
                  DETAILED AUDIT LOG
                </span>
                <h3 className="mt-0.5 text-base font-bold text-[#0F172A]">
                  30-Query Multilingual Evaluation Matrix
                </h3>
              </div>
              <span className="mono text-[11px] text-[#64748B]">
                queries_eval.json
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] mono text-[10px] uppercase text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2.5">ID</th>
                    <th className="px-3 py-2.5">Lang</th>
                    <th className="px-3 py-2.5">Query</th>
                    <th className="px-3 py-2.5">Top-1 Passage</th>
                    <th className="px-3 py-2.5">R@1</th>
                    <th className="px-3 py-2.5">R@3</th>
                    <th className="px-3 py-2.5">Cluster</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.sample_results.map((item) => (
                    <tr key={item.query_id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2 mono text-[11px] font-semibold text-[#0F172A]">
                        {item.query_id}
                      </td>
                      <td className="px-3 py-2 mono text-[11px] text-[#1E3A8A]">
                        {item.language}
                      </td>
                      <td className="max-w-md px-3 py-2 text-[#334155]">
                        {item.query}
                      </td>
                      <td className="px-3 py-2 mono text-[11px] text-[#475569]">
                        {item.top1_passage_id}
                      </td>
                      <td className="px-3 py-2">
                        {item.hit_at_1 ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-slate-300" />
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {item.hit_at_3 ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {item.cluster_hit ? (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 mono text-[10px] text-emerald-700">
                            MATCH
                          </span>
                        ) : (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 mono text-[10px] text-slate-500">
                            MISS
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Metric Explainer Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          [
            "Recall@k",
            "Fraction of labeled relevant passages retrieved in the top k results across Marathi, Hindi, Hinglish, and English queries.",
          ],
          [
            "MRR",
            "Mean Reciprocal Rank of the first ground-truth GR or civic charter passage retrieved.",
          ],
          [
            "Cluster purity",
            "Fraction of multilingual citizen grievances matched to their true incident cluster at 256-d.",
          ],
        ].map(([title, desc]) => (
          <div className="card-surface rounded-2xl p-5" key={title}>
            <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
            <p className="mt-1.5 text-xs leading-6 text-[#64748B]">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

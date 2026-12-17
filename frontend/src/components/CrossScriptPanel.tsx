"use client";

import React, { useState } from "react";
import { analyzeQuery } from "@/lib/api";
import { mockAnalyze } from "@/lib/mockFixtures";
import type { DataSourceMode, MatryoshkaDim } from "@/lib/types";

interface CrossScriptPanelProps {
  mode: DataSourceMode;
  dimension: MatryoshkaDim;
}

const CROSS_QUERIES = [
  { language: "Marathi", text: "प्रभाग ४ मध्ये तीन दिवस पाणी नाही." },
  { language: "Hindi", text: "वार्ड 4 में तीन दिन से पानी नहीं आ रहा।" },
  {
    language: "Hinglish",
    text: "ward 4 me 3 din se paani nahi aa raha hai, pipeline tut gayi hai",
  },
  { language: "English", text: "No water supply in ward 4 for three days." },
];

interface ComparisonRow {
  language: string;
  query: string;
  passageId?: string;
  sourceName?: string;
  score?: number;
  error?: string;
}

export default function CrossScriptPanel({
  mode,
  dimension,
}: CrossScriptPanelProps) {
  const [rows, setRows] = useState<ComparisonRow[]>([]);
  const [running, setRunning] = useState(false);
  const [runKey, setRunKey] = useState("");

  const runComparison = async () => {
    setRunning(true);
    setRows([]);
    const key = `${mode}-${dimension}`;
    setRunKey(key);
    try {
      const items = await Promise.all(
        CROSS_QUERIES.map(async (q) => {
          if (mode === "mock") {
            const res = mockAnalyze(q.text, dimension);
            const top = res.ranked_clauses[0];
            return {
              language: q.language,
              query: q.text,
              passageId: top?.passage_id,
              sourceName: top?.source_name,
              score: top?.score,
            };
          }
          try {
            const res = await analyzeQuery(q.text, dimension, 3);
            const top = res.ranked_clauses[0];
            return {
              language: q.language,
              query: q.text,
              passageId: top?.passage_id,
              sourceName: top?.source_name,
              score: top?.score,
            };
          } catch (err) {
            return {
              language: q.language,
              query: q.text,
              error: err instanceof Error ? err.message : "Request failed",
            };
          }
        })
      );
      setRows(items);
    } finally {
      setRunning(false);
    }
  };

  const visible = runKey === `${mode}-${dimension}` ? rows : [];
  const allMatch =
    visible.length === 4 &&
    visible.every((r) => r.passageId && r.passageId === visible[0].passageId);

  return (
    <section className="card-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Cross-Script Comparison
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Compare four equivalent, manually authored water outage queries.
          </p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={() => void runComparison()}
          className="rounded-full bg-[#211d35] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-violet-800 disabled:opacity-50 cursor-pointer"
        >
          {running ? "Comparing…" : "Run comparison"}
        </button>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        {mode === "mock"
          ? "Demo: all four variants point to the illustrative fixture; not measured retrieval."
          : `Live: one Param2-Embedding-1.4B request per language at ${dimension}d.`}
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-[510px] w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600">
              <th className="py-3 pr-3 font-semibold">Query</th>
              <th className="py-3 pr-3 font-semibold">Top source / ID</th>
              <th className="py-3 text-right font-semibold">Cosine</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {CROSS_QUERIES.map((q) => {
              const r = visible.find((v) => v.language === q.language);
              return (
                <tr key={q.language}>
                  <td className="py-4 pr-3">
                    <div className="font-semibold text-[#111827]">
                      {q.language}
                    </div>
                    <div className="mt-1 devanagari text-slate-600">{q.text}</div>
                  </td>
                  <td className="py-4 pr-3 text-slate-600">
                    {r?.error ? (
                      <span className="text-rose-700">{r.error}</span>
                    ) : r?.sourceName ? (
                      <>
                        <div className="text-slate-800">{r.sourceName}</div>
                        <div className="font-mono text-[11px] text-gray-400">
                          {r.passageId}
                        </div>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-4 text-right font-mono text-slate-700">
                    {typeof r?.score === "number" ? r.score.toFixed(3) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {visible.length === 4 && (
        <p className="mt-4 text-xs text-slate-600">
          {allMatch
            ? `Same top passage ID (${visible[0].passageId}) across all four queries.`
            : "Different or missing top IDs; inspect retrieval results."}
        </p>
      )}
    </section>
  );
}

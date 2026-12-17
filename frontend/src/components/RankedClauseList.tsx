"use client";

import React from "react";
import type {
  AnalyzeResponse,
  HighlightSpan,
  MatryoshkaDim,
  RankedClause,
} from "@/lib/types";

interface RankedClauseListProps {
  analysis: AnalyzeResponse;
  queryDisplay: string;
  detectedScript: string;
  clauses: RankedClause[];
  activeDim: MatryoshkaDim;
}

function renderHighlightedText(text: string, highlights: HighlightSpan[]) {
  if (!highlights || highlights.length === 0) {
    return <span>{text}</span>;
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  for (const span of highlights) {
    if (span.start < cursor || span.end > text.length) continue;
    if (span.start > cursor) {
      parts.push(
        <span key={`plain-${cursor}`}>{text.slice(cursor, span.start)}</span>
      );
    }
    parts.push(
      <mark
        key={`hl-${span.start}-${span.end}`}
        title={`Cross-lingual concept: ${span.concept_label}`}
        className="rounded bg-amber-100 px-0.5 text-inherit"
      >
        {text.slice(span.start, span.end)}
      </mark>
    );
    cursor = span.end;
  }

  if (cursor < text.length) {
    parts.push(<span key={`tail-${cursor}`}>{text.slice(cursor)}</span>);
  }

  return <>{parts}</>;
}

function pillTone(status: RankedClause["status_pill"]) {
  if (status === "Exception / Disqualifier") {
    return "bg-rose-50 text-rose-700";
  }
  if (status === "Conflicting Circular") {
    return "bg-amber-50 text-amber-800";
  }
  if (status === "Eligible Clause") {
    return "bg-emerald-50 text-emerald-700";
  }
  return "bg-slate-100 text-slate-600";
}

function downloadReport(analysis: AnalyzeResponse) {
  const report = {
    title: "NiyamSetu audit report",
    generated_at: new Date().toISOString(),
    data_status:
      analysis.data_mode === "mock"
        ? "Synthetic demo only, not official policy or measured scores"
        : "Live Param2-Embedding-1.4B response; retrieved passages require verification",
    ...analysis,
  };
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "niyamsetu-audit.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function RankedClauseList({
  analysis,
  queryDisplay,
  detectedScript,
  clauses,
  activeDim,
}: RankedClauseListProps) {
  const isMock = analysis.data_mode === "mock";

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#111827]">
          Ranked Clause Matches
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
            {activeDim}d reported
          </span>
          <button
            type="button"
            onClick={() => downloadReport(analysis)}
            className="rounded-full border border-violet-200 bg-white px-4 py-1.5 text-xs font-medium text-violet-700 transition hover:bg-violet-50 cursor-pointer"
          >
            Download audit report
          </button>
        </div>
      </div>

      {/* Active Query Summary Card */}
      <div className="card-surface p-6">
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            isMock
              ? "bg-amber-50 text-amber-800"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {isMock ? "Synthetic demo · not verified policy" : "Live backend response"}
        </span>
        <p className="mt-3 devanagari text-sm leading-6 text-[#111827]">
          {queryDisplay}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {detectedScript}
          {analysis.preprocessing.transliterated_devanagari
            ? ` · Transliteration: ${analysis.preprocessing.transliterated_devanagari}`
            : ""}
        </p>
      </div>

      {/* Spacious Individual Passage Cards */}
      {clauses.map((item) => (
        <article
          key={item.clause_id}
          className="card-surface p-6 transition hover:shadow-md"
        >
          <div className="flex flex-wrap items-start gap-2.5">
            <span className="font-mono text-sm text-slate-400">#{item.rank}</span>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-[#111827]">
                {item.source_name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {item.scheme} · {item.language}
              </p>
            </div>
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${pillTone(
                item.status_pill
              )}`}
            >
              {item.status_pill}
            </span>
          </div>

          <p className="my-5 whitespace-pre-wrap devanagari text-[15px] leading-7 text-[#111827]">
            {renderHighlightedText(item.text, item.highlights)}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
            <span className="text-xs text-slate-500">
              {item.url && /^https?:\/\//i.test(item.url) ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-violet-700 underline hover:text-violet-900"
                >
                  Open official source ↗
                </a>
              ) : isMock ? (
                "Illustrative fixture · not an official source"
              ) : (
                `${item.source_type} · Effective ${item.effective_date}`
              )}
              {item.url ? ` · ${item.source_type}` : ""}
            </span>
            <span className="font-mono text-sm text-violet-700">
              {item.score.toFixed(3)}{" "}
              <span className="font-sans text-xs text-slate-500">cosine</span>
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

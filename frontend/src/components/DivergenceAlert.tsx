"use client";

import React from "react";
import type { DivergenceAlert as DivergenceAlertType, ExceptionTrapAlert } from "@/lib/types";

interface DivergenceAlertProps {
  exceptionTrap?: ExceptionTrapAlert | null;
  divergenceAlert?: DivergenceAlertType | null;
  onInspectConflictsTab?: () => void;
}

export default function DivergenceAlert({
  exceptionTrap,
  divergenceAlert,
  onInspectConflictsTab,
}: DivergenceAlertProps) {
  if (!exceptionTrap?.triggered && !divergenceAlert?.triggered) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Exception / Disqualifier Alert Banner */}
      {exceptionTrap?.triggered && (
        <div className="rounded-2xl p-4 sm:p-5 bg-rose-50/95 border border-rose-200 text-rose-950 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 text-xs mono uppercase tracking-wider font-semibold text-rose-700">
              <span className="w-2 h-2 rounded-full bg-rose-600" />
              Exception / Disqualifier Clause Triggered
            </div>
            <span className="text-xs mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">
              cos {exceptionTrap.highest_exception_score.toFixed(3)}
            </span>
          </div>
          <p className="text-sm devanagari leading-relaxed">
            <strong>{exceptionTrap.source_name}:</strong> {exceptionTrap.clause_text}
          </p>
        </div>
      )}

      {/* Semantic Triangulation Callout + Side-by-Side Comparison */}
      {divergenceAlert?.triggered && (
        <div className="rounded-2xl p-4 sm:p-5 bg-amber-50/90 border border-amber-200 text-amber-950 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs mono uppercase tracking-wider font-semibold text-amber-800">
                Semantic Triangulation • Cross-Authority Divergence Flagged
              </div>
              <p className="text-xs text-amber-900 mt-0.5">
                {divergenceAlert.source_a.source_type} (Query↔A:{" "}
                <strong className="mono">
                  {divergenceAlert.source_a.query_similarity.toFixed(2)}
                </strong>
                ) vs {divergenceAlert.source_b.source_type} (Query↔B:{" "}
                <strong className="mono">
                  {divergenceAlert.source_b.query_similarity.toFixed(2)}
                </strong>
                ) — Inter-clause similarity dropped to{" "}
                <strong className="mono">
                  {divergenceAlert.inter_clause_similarity.toFixed(3)}
                </strong>
                .
              </p>
            </div>
            {onInspectConflictsTab && (
              <button
                type="button"
                onClick={onInspectConflictsTab}
                className="text-xs mono font-semibold px-3 py-1.5 rounded-lg bg-amber-900 text-white hover:bg-amber-800 transition cursor-pointer"
              >
                Inspect Side-by-Side →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white/90 border border-blue-200/80">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] mono font-semibold text-[#1E3A8A] uppercase">
                  Source A • {divergenceAlert.source_a.source_type}
                </span>
                <span className="text-[11px] mono text-[#1E3A8A] font-semibold">
                  {divergenceAlert.source_a.query_similarity.toFixed(2)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mb-1">
                {divergenceAlert.source_a.source_name}
              </div>
              <p className="text-xs devanagari text-slate-800 leading-relaxed">
                {divergenceAlert.source_a.text}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-white/90 border border-amber-200">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] mono font-semibold text-amber-800 uppercase">
                  Source B • {divergenceAlert.source_b.source_type}
                </span>
                <span className="text-[11px] mono text-amber-900 font-semibold">
                  {divergenceAlert.source_b.query_similarity.toFixed(2)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mb-1">
                {divergenceAlert.source_b.source_name}
              </div>
              <p className="text-xs devanagari text-slate-800 leading-relaxed">
                {divergenceAlert.source_b.text}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

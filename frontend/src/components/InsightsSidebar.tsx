"use client";

import React, { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import type { AnalyzeResponse, MissingFieldKey } from "@/lib/types";

interface InsightsSidebarProps {
  data: AnalyzeResponse;
  loading?: boolean;
  onApplyClarifications?: (fields: Record<string, string>) => void;
}

const FIELD_LABELS: Record<MissingFieldKey, string> = {
  city: "City / Municipality",
  district: "District",
  ward_number: "Ward number",
  duration: "Duration of problem",
  scheme_name: "Scheme name",
};

export default function InsightsSidebar({
  data,
  loading = false,
  onApplyClarifications,
}: InsightsSidebarProps) {
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});

  // Sync draft state when query / applied clarifications reset
  useEffect(() => {
    setDraftValues({});
  }, [data.preprocessing.original_text]);

  const exceptions = data.ranked_clauses.filter(
    (c) => c.clause_type === "EXCEPTION / DISQUALIFIER"
  );

  const missingFields = data.missing_fields ?? [];
  const applied = data.applied_clarifications ?? {};
  const appliedEntries = Object.entries(applied).filter(([, v]) => Boolean(v));
  const hasAnyDraft = missingFields.some(
    (f) => (draftValues[f.key] || "").trim().length > 0
  );

  const handleClarificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnyDraft || !onApplyClarifications) return;
    const merged: Record<string, string> = { ...applied };
    for (const f of missingFields) {
      const val = (draftValues[f.key] || "").trim();
      if (val) {
        merged[f.key] = val;
      }
    }
    onApplyClarifications(merged);
    setDraftValues({});
  };

  const buttonLabel =
    data.data_mode === "mock"
      ? "Record clarification"
      : missingFields.some((f) => f.key === "city" || f.key === "district")
      ? "Add location & re-analyze"
      : "Add clarification & re-analyze";

  return (
    <div className="space-y-6">
      {/* Policy Exception Shield */}
      <section className="card-surface border-rose-200 p-6">
        <h3 className="text-base font-semibold text-[#111827]">
          Policy Exception Shield
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Potential exclusion clauses · review required
        </p>
        {exceptions.length > 0 ? (
          <div className="mt-4 space-y-3">
            {exceptions.slice(0, 2).map((p) => (
              <div
                key={p.clause_id}
                className="rounded-xl bg-rose-50 p-3.5 text-rose-950"
              >
                <p className="text-xs font-semibold text-rose-800">
                  {p.source_name}
                </p>
                <p className="mt-2 devanagari text-sm leading-6">{p.text}</p>
                <p className="mt-2 font-mono text-xs text-rose-700">
                  {p.score.toFixed(3)} cosine
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            No exclusion candidate above threshold. This does not confirm
            eligibility.
          </p>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Markers alone do not prove disqualification.
        </p>
      </section>

      {/* Department Routing */}
      <section className="card-surface p-6">
        <h3 className="text-base font-semibold text-[#111827]">
          Department Routing
        </h3>
        {data.routing ? (
          <div className="mt-3">
            <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
              {data.data_mode === "mock"
                ? "Illustrative routing"
                : "Recommended department"}
            </span>
            <h4 className="mt-3 text-lg font-semibold text-[#111827]">
              {data.routing.department}
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              {data.routing.category}
            </p>
            {typeof data.routing.score === "number" && (
              <p className="mt-3 font-mono text-sm text-violet-700">
                {data.routing.score.toFixed(2)} cosine
              </p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            No department recommendation available.
          </p>
        )}
        <p className="mt-3 text-xs text-slate-500">
          No complaint is automatically submitted.
        </p>
      </section>

      {/* Interactive Grievance Clarification System (Missing Information) */}
      <section className="card-surface p-6">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-amber-700" />
          <h3 className="text-base font-semibold text-[#111827]">
            Missing Information
          </h3>
        </div>

        {/* Display recorded clarifications */}
        {appliedEntries.length > 0 && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap gap-1.5">
              {appliedEntries.map(([k, v]) => (
                <span
                  key={k}
                  className="inline-flex items-center rounded-full bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#111827]"
                >
                  {FIELD_LABELS[k as MissingFieldKey] || k}: {v}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {data.data_mode === "mock"
                ? "Recorded in Mock Demo without running new semantic analysis. Switch to Live API to re-analyze with Param2-Embedding-1.4B."
                : "Applied to live Param2-Embedding-1.4B re-analysis and department routing."}
            </p>
          </div>
        )}

        {missingFields.length > 0 ? (
          <form onSubmit={handleClarificationSubmit} className="mt-3 space-y-4">
            {missingFields.map((field) => (
              <div key={field.key} className="space-y-2">
                <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm leading-6 text-[#111827]">
                  {field.prompt}
                </p>
                <label
                  htmlFor={`clarify-${field.key}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  {field.label}
                </label>
                <input
                  id={`clarify-${field.key}`}
                  type={field.input_type}
                  min={field.input_type === "number" ? 1 : undefined}
                  value={draftValues[field.key] || ""}
                  onChange={(e) =>
                    setDraftValues((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            ))}

            <button
              type="submit"
              disabled={!hasAnyDraft || loading}
              className={`w-full rounded-full py-2.5 text-sm font-medium transition ${
                hasAnyDraft && !loading
                  ? "bg-[#211d35] text-white hover:bg-violet-800 cursor-pointer shadow-sm"
                  : "bg-slate-200 text-slate-500 cursor-not-allowed"
              }`}
            >
              {loading ? "Re-analyzing…" : buttonLabel}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            {appliedEntries.length > 0
              ? "All detected clarification fields provided."
              : "No additional details requested."}
          </p>
        )}
      </section>
    </div>
  );
}

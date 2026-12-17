"use client";

import React from "react";
import { AlertTriangle, ArrowUpRight, GitCompareArrows } from "lucide-react";
import type { AmendmentRecord, ConflictsResponse } from "@/lib/types";

interface ConflictAuditTabProps {
  data: ConflictsResponse | null;
  amendments?: AmendmentRecord[];
  loading: boolean;
  error: string | null;
  onTestSchemeInTriage: (query: string) => void;
}

const SCHEME_TEST_QUERY: Record<string, string> = {
  "PM-KISAN Samman Nidhi":
    "किसान सम्मान निधि में क्या राज्य और केंद्र की आय सीमा और पात्रता नियम अलग हैं?",
  "PM-KISAN Samman Nidhi (Demo Fixture)":
    "किसान सम्मान निधि में क्या राज्य और केंद्र की आय सीमा और पात्रता नियम अलग हैं?",
  "Mukhyamantri Majhi Ladki Bahin Yojana":
    "माझ्या पतीचा आयकर भरला जातो, मला लाडकी बहीण योजनेचा लाभ मिळेल का?",
  "PMAY-Urban / Gharakul Housing Subsidy":
    "PMAY gharakul yojana madhe utpanna maryada kiti aahe ani kon apatra aahe?",
  "Municipal Water Supply & Civic Grievance Charter":
    "ward 4 me 3 din se paani nahi aa raha hai, pipeline tut gayi hai",
};

export default function ConflictAuditTab({
  data,
  amendments = [],
  loading,
  error,
  onTestSchemeInTriage,
}: ConflictAuditTabProps) {
  if (loading) {
    return (
      <div className="card-surface rounded-2xl p-8 text-center text-sm text-[#64748B]">
        Running deterministic pairwise cosine audit across indexed GRs...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card-surface rounded-2xl border-amber-200 bg-[#FEFCE8]/60 p-6 text-sm text-[#92400E]">
        {error || "Conflict audit unavailable until embeddings_cache.npz is generated."}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="eyebrow-mono font-semibold text-[#1E3A8A]">
              ZERO-LLM SEMANTIC TRIANGULATION AUDIT • 2048-D
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#0F172A]">
              Inter-Document GR &amp; Circular Divergence Registry
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Pairs of distinct official sources within the same policy scheme whose direct
              2048-d cosine similarity falls below{" "}
              <span className="mono font-semibold text-[#0F172A]">
                {data.divergence_threshold.toFixed(2)}
              </span>
              . Numerical differences and low cosine similarity require human review.
            </p>
          </div>
          <div className="flex items-center gap-3 mono text-xs">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-center">
              <div className="text-[10px] uppercase text-[#64748B]">Clauses Indexed</div>
              <div className="text-base font-bold text-[#0F172A]">
                {data.total_clauses_indexed}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-[#FEFCE8] px-3.5 py-2 text-center">
              <div className="text-[10px] uppercase text-[#B45309]">Divergences</div>
              <div className="text-base font-bold text-[#92400E]">
                {data.conflicts.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Conflict Pairs */}
      <div className="space-y-4">
        {data.conflicts.map((pair) => (
          <div key={pair.conflict_id} className="card-surface rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-[#0F172A] px-2 py-0.5 mono text-xs font-bold text-white">
                  {pair.conflict_id}
                </span>
                <span className="text-sm font-bold text-[#0F172A]">{pair.scheme}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 mono text-xs font-bold text-[#92400E]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  A↔B Cosine: {pair.inter_clause_similarity.toFixed(3)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onTestSchemeInTriage(
                      SCHEME_TEST_QUERY[pair.scheme] || pair.clause_a.text.slice(0, 90)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#1E3A8A] hover:bg-[#EFF6FF] cursor-pointer"
                >
                  <span>Triangulate in Triage</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-2 flex items-center justify-between mono text-[10px]">
                  <span className="rounded bg-[#EFF6FF] px-2 py-0.5 font-semibold uppercase text-[#1E3A8A]">
                    {pair.clause_a.source_type}
                  </span>
                  <span className="text-[#64748B]">{pair.clause_a.language}</span>
                </div>
                <p className="mb-1.5 text-xs font-semibold text-[#0F172A]">
                  {pair.clause_a.source_name}
                </p>
                <p className="text-sm devanagari leading-relaxed text-[#334155]">
                  {pair.clause_a.text}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-2 flex items-center justify-between mono text-[10px]">
                  <span className="rounded bg-[#FEFCE8] px-2 py-0.5 font-semibold uppercase text-[#B45309] border border-amber-200">
                    {pair.clause_b.source_type}
                  </span>
                  <span className="text-[#64748B]">{pair.clause_b.language}</span>
                </div>
                <p className="mb-1.5 text-xs font-semibold text-[#0F172A]">
                  {pair.clause_b.source_name}
                </p>
                <p className="text-sm devanagari leading-relaxed text-[#334155]">
                  {pair.clause_b.text}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs text-[#64748B]">
              <GitCompareArrows className="h-3.5 w-3.5 text-[#1E3A8A]" />
              <span>{pair.audit_note}</span>
            </div>
          </div>
        ))}
      </div>

      {/* GR Amendment Tracker */}
      <div className="card-surface rounded-2xl p-5 sm:p-6">
        <span className="eyebrow-mono font-semibold text-[#1E3A8A]">
          CHRONOLOGICAL CIRCULAR LINEAGE
        </span>
        <h3 className="mt-1 text-base font-bold text-[#0F172A]">
          GR Amendment Tracker
        </h3>
        <p className="text-xs text-[#64748B] mt-0.5">
          Document references and effective dates · manual verification required
        </p>

        {amendments.length > 0 ? (
          <ol className="mt-4 space-y-3">
            {[...amendments]
              .sort((a, b) =>
                (a.published_date || "").localeCompare(b.published_date || "")
              )
              .map((a) => (
                <li
                  key={a.id}
                  className="border-l-2 border-[#1E3A8A]/40 pl-4 py-0.5"
                >
                  <div className="text-sm font-semibold text-[#0F172A]">
                    {a.title}
                  </div>
                  <div className="text-xs text-[#64748B] mono mt-0.5">
                    {a.gr_number || "GR number unavailable"} · Published:{" "}
                    {a.published_date || "—"} · Effective:{" "}
                    {a.effective_date || "—"}
                  </div>
                  {a.reference && (
                    <div className="text-xs text-[#1E3A8A] mt-1">
                      Authority: {a.reference}
                    </div>
                  )}
                </li>
              ))}
          </ol>
        ) : (
          <p className="text-xs text-[#64748B] mt-3">
            Run a query in Grievance Triage to load the chronological GR lineage for that scheme.
          </p>
        )}
        <p className="text-[11px] text-[#94A3B8] mt-3 pt-2.5 border-t border-slate-100">
          The latest date alone does not prove supersession.
        </p>
      </div>
    </div>
  );
}

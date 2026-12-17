"use client";

import React, { useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronUp, Layers } from "lucide-react";
import type { ClustersResponse } from "@/lib/types";

interface ClusterRadarTabProps {
  data: ClustersResponse | null;
  loading: boolean;
  error: string | null;
  onInspectClusterInTriage: (representativeText: string) => void;
}

export default function ClusterRadarTab({
  data,
  loading,
  error,
  onInspectClusterInTriage,
}: ClusterRadarTabProps) {
  const [expandedCluster, setExpandedCluster] = useState<string | null>("CLU-W4-WATER");

  if (loading) {
    return (
      <div className="card-surface rounded-2xl p-8 text-center text-sm text-[#64748B]">
        Computing Stage-1 256-dim cosine clusters across 120 multilingual complaints...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card-surface rounded-2xl border-amber-200 bg-[#FEFCE8]/60 p-6 text-sm text-[#92400E]">
        {error || "Cluster radar unavailable until embeddings_cache.npz is generated."}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="eyebrow-mono font-semibold text-[#1E3A8A]">
              STAGE 1 • 256-D VECTOR DEDUPLICATION RADAR
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#0F172A]">
              Active Civic Incident Clusters ({data.total_grievances} Grievances)
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Incoming Marathi, Hindi, Hinglish &amp; English citizen complaints truncated to{" "}
              <span className="font-mono font-semibold text-[#0F172A]">
                {data.clustering_dim}d
              </span>{" "}
              and deduplicated at cosine threshold{" "}
              <span className="font-mono font-semibold text-[#0F172A]">
                &gt; {data.similarity_threshold.toFixed(2)}
              </span>
              .
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 font-mono">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-center">
              <div className="text-[10px] uppercase text-[#64748B]">Raw Tickets</div>
              <div className="text-lg font-bold text-[#0F172A]">
                {data.total_grievances}
              </div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#EFF6FF] px-3.5 py-2.5 text-center">
              <div className="text-[10px] uppercase text-[#1E3A8A]">Incident Clusters</div>
              <div className="text-lg font-bold text-[#1E3A8A]">
                {data.total_clusters}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-center">
              <div className="text-[10px] uppercase text-emerald-700">Dedup Savings</div>
              <div className="text-lg font-bold text-emerald-700">
                {data.overall_dedup_reduction_pct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cluster Cards */}
      <div className="space-y-3">
        {data.clusters.map((cluster) => {
          const isOpen = expandedCluster === cluster.cluster_id;
          return (
            <div key={cluster.cluster_id} className="card-surface rounded-2xl overflow-hidden">
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                        <Layers className="h-3 w-3" />
                        {cluster.cluster_id}
                      </span>
                      <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] text-[#475569]">
                        {cluster.ward}
                      </span>
                      <span className="rounded-md bg-[#FEFCE8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] border border-amber-200">
                        {cluster.total_complaints} complaints → 1 incident
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {cluster.cluster_title}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Centroid complaint: “{cluster.representative_complaint}”
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-right font-mono">
                      <div className="text-[9px] uppercase text-[#64748B]">
                        Avg 256d Intra-Sim
                      </div>
                      <div className="text-sm font-bold text-[#0F172A]">
                        {cluster.avg_intra_similarity_256d.toFixed(3)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectClusterInTriage(cluster.representative_complaint)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
                    >
                      <span>Triage Centroid</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCluster(isOpen ? null : cluster.cluster_id)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
                    >
                      <span>{isOpen ? "Hide" : "Samples"}</span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Language Breakdown Bar */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {Object.entries(cluster.language_breakdown).map(([lang, count]) => (
                    <span
                      key={lang}
                      className="rounded-full border border-blue-200/80 bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#1E3A8A]"
                    >
                      {lang}: {count}
                    </span>
                  ))}
                  <span className="ml-auto font-mono text-[11px] text-emerald-700 font-semibold">
                    {cluster.deduplication_savings_pct.toFixed(1)}% ticket volume reduction
                  </span>
                </div>
              </div>

              {/* Expanded Member Grievances */}
              {isOpen && (
                <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {cluster.complaints.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs"
                      >
                        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[#64748B]">
                          <span>
                            {item.id} • {item.language}
                          </span>
                          <span className="font-semibold text-[#1E3A8A]">
                            centroid cos={item.similarity_256d.toFixed(3)}
                          </span>
                        </div>
                        <p className="text-[#0F172A] leading-relaxed">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

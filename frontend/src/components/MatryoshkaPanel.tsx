"use client";

import React from "react";
import type {
  MatryoshkaDim,
  MatryoshkaMetricPoint,
  Stage1ClusterMatch,
} from "@/lib/types";

interface MatryoshkaPanelProps {
  activeDim: MatryoshkaDim;
  onSelectDim: (dim: MatryoshkaDim) => void;
  metrics: MatryoshkaMetricPoint[];
  embedLatencyMs: number;
  stage1LatencyMs: number;
  stage2LatencyMs: number;
  stage1Cluster: Stage1ClusterMatch;
  loading: boolean;
  isMock?: boolean;
}

export default function MatryoshkaPanel({
  activeDim,
  stage1LatencyMs,
  stage2LatencyMs,
  embedLatencyMs,
  stage1Cluster,
  isMock,
}: MatryoshkaPanelProps) {
  const totalMs = embedLatencyMs + stage1LatencyMs + stage2LatencyMs;

  return (
    <div className="space-y-6">
      {/* Matryoshka Funnel Card */}
      <section className="card-surface p-6">
        <h3 className="text-base font-semibold text-[#111827]">
          Matryoshka funnel
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          {isMock
            ? "Illustrative pipeline; no model calls"
            : "Backend-reported telemetry"}
        </p>

        <div className="mt-5 space-y-5">
          {[
            {
              label: "Fast candidate retrieval",
              dim: 256,
              ms: stage1LatencyMs,
              barClass: "bg-violet-300",
            },
            {
              label: "Precision audit",
              dim: activeDim,
              ms: stage2LatencyMs,
              barClass: "bg-violet-500",
            },
          ].map((stage) => {
            const widthPct = Math.min(100, (stage.dim / 2048) * 100);
            return (
              <div key={stage.label}>
                <div className="flex justify-between gap-2 text-xs text-slate-700">
                  <span>{stage.label}</span>
                  <span className="font-mono text-violet-700">{stage.dim}d</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-2 rounded-full ${stage.barClass}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {stage.ms.toFixed(1)} ms
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
          Candidates: {stage1Cluster.total_cluster_size} · Total:{" "}
          {totalMs.toFixed(1)} ms
        </div>
      </section>

      {/* Civic Grievance Cluster Card */}
      <section className="card-surface p-6">
        <h3 className="text-base font-semibold text-[#111827]">
          Civic grievance cluster
        </h3>

        <div className="mt-4 flex items-end gap-3">
          <span className="text-4xl font-semibold tracking-tight text-[#111827]">
            {stage1Cluster.total_cluster_size}
          </span>
          <span className="pb-1 text-sm text-slate-500">similar reports</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {Object.keys(stage1Cluster.language_breakdown).map((lang) => (
            <span
              key={lang}
              className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700"
            >
              {lang}
            </span>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {stage1Cluster.cluster_title} · {stage1Cluster.ward}
        </p>

        <details className="mt-4 border-t border-slate-100 pt-3">
          <summary className="cursor-pointer text-sm font-medium text-[#111827]">
            View sample reports ({stage1Cluster.sample_complaints.length})
          </summary>
          <ul className="mt-3 space-y-2.5">
            {stage1Cluster.sample_complaints.slice(0, 5).map((item) => (
              <li
                key={item.id}
                className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-700"
              >
                <span className="mr-2 font-mono text-[10px] text-violet-700">
                  {item.language} · {item.similarity_256d.toFixed(2)}
                </span>
                <span className="devanagari">{item.text}</span>
              </li>
            ))}
          </ul>
        </details>

        <p className="mt-3 text-xs text-slate-500">
          Similar reports may describe different incidents. Report count is not
          verified severity.
        </p>
      </section>
    </div>
  );
}

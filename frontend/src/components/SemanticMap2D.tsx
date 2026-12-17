"use client";

import React, { useMemo, useState } from "react";
import type { SemanticPoint2D } from "@/lib/types";

interface SemanticMap2DProps {
  points: SemanticPoint2D[];
  isMock?: boolean;
}

const PALETTE: Record<string, string> = {
  Marathi: "#7160c8",
  Hindi: "#d59b47",
  English: "#398b9d",
  Hinglish: "#d07891",
};

export default function SemanticMap2D({ points, isMock }: SemanticMap2DProps) {
  const [langFilter, setLangFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const availableLanguages = useMemo(
    () =>
      Array.from(
        new Set(points.filter((p) => p.kind !== "query").map((p) => p.language))
      ),
    [points]
  );

  const filteredPoints = useMemo(
    () =>
      points.filter(
        (p) =>
          (langFilter === "all" || p.language === langFilter || p.kind === "query") &&
          (kindFilter === "all" || p.kind === kindFilter || p.kind === "query")
      ),
    [points, langFilter, kindFilter]
  );

  const limits = useMemo(() => {
    return {
      x0: Math.min(-0.1, ...points.map((p) => p.x)),
      x1: Math.max(0.1, ...points.map((p) => p.x)),
      y0: Math.min(-0.1, ...points.map((p) => p.y)),
      y1: Math.max(0.1, ...points.map((p) => p.y)),
    };
  }, [points]);

  const active = filteredPoints.find((p) => p.id === selectedId);

  return (
    <section className="card-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Semantic alignment map
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {isMock
              ? "Illustrative coordinates · not computed PCA"
              : "Backend-supplied 2D PCA projection"}
          </p>
        </div>

        <div className="flex gap-2">
          <select
            aria-label="Filter language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white p-2 text-xs"
          >
            <option value="all">All languages</option>
            {availableLanguages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter point type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white p-2 text-xs"
          >
            <option value="all">All types</option>
            <option value="clause">Passages</option>
            <option value="grievance">Complaints</option>
          </select>
        </div>
      </div>

      {!filteredPoints.length ? (
        <div className="my-4 flex h-40 items-center justify-center rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
          No points to display.
        </div>
      ) : (
        <svg
          viewBox="0 0 440 250"
          className="mt-4 w-full rounded-xl bg-[#faf9fd]"
          role="img"
          aria-label="2D semantic alignment scatter plot"
        >
          <rect
            x="35"
            y="20"
            width="380"
            height="200"
            fill="white"
            stroke="#e5e7eb"
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} stroke="#edeaf5">
              <line x1={35 + i * 95} y1="20" x2={35 + i * 95} y2="220" />
              <line x1="35" y1={20 + i * 50} x2="415" y2={20 + i * 50} />
            </g>
          ))}

          {filteredPoints.map((p) => {
            const xSpan = Math.max(limits.x1 - limits.x0, 1e-4);
            const ySpan = Math.max(limits.y1 - limits.y0, 1e-4);
            const x = 50 + ((p.x - limits.x0) / xSpan) * 350;
            const y = 205 - ((p.y - limits.y0) / ySpan) * 170;

            return (
              <g
                key={p.id}
                tabIndex={0}
                role="button"
                aria-label={p.label}
                onClick={() => setSelectedId(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(p.id);
                  }
                }}
                className="cursor-pointer outline-violet-500"
              >
                <title>{p.label}</title>
                <circle
                  cx={x}
                  cy={y}
                  r={p.kind === "query" ? 8 : 6}
                  fill={
                    p.kind === "query"
                      ? "#111827"
                      : PALETTE[p.language] || "#94a3b8"
                  }
                  stroke={active?.id === p.id ? "#111827" : "white"}
                  strokeWidth={active?.id === p.id ? 3 : 1.5}
                />
                {p.kind === "query" && (
                  <text x={x + 10} y={y - 7} fontSize="10" fill="#111827">
                    Query
                  </text>
                )}
              </g>
            );
          })}

          <text
            x="225"
            y="242"
            textAnchor="middle"
            fontSize="10"
            fill="#64748b"
          >
            Component 1
          </text>
          <text
            x="12"
            y="120"
            transform="rotate(-90 12 120)"
            textAnchor="middle"
            fontSize="10"
            fill="#64748b"
          >
            Component 2
          </text>
        </svg>
      )}

      <div className="mt-3 flex flex-wrap gap-3">
        {availableLanguages.map((lang) => (
          <span
            key={lang}
            className="flex items-center gap-1.5 text-xs text-slate-500"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: PALETTE[lang] || "#94a3b8" }}
            />
            {lang}
          </span>
        ))}
      </div>

      <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
        {active
          ? `${active.language} · ${active.kind} · ${active.label}`
          : "Select a dot to inspect its source or complaint. 2D distance is not a validated similarity score."}
      </p>
    </section>
  );
}

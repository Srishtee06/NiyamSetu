"use client";

import React from "react";
import type { HealthResponse, TabKey } from "@/lib/types";

interface HeaderProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  health: HealthResponse | null;
  hasConflictAlert?: boolean;
}

const TABS: { key: TabKey; label: string }[] = [
  { key: "triage", label: "Grievance Triage" },
  { key: "conflicts", label: "GR Conflict Audit" },
  { key: "clusters", label: "Cluster Radar" },
  { key: "eval", label: "Eval & Benchmarks" },
];

export default function Header({
  activeTab,
  onTabChange,
  hasConflictAlert = false,
}: HeaderProps) {
  return (
    <nav className="sticky top-0 z-20 border-b border-gray-200 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#252044] text-xl text-white">
            ◈
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-[#111827]">
              NiyamSetu
            </div>
            <p className="text-[10px] tracking-widest text-gray-500 uppercase">
              Civic Intelligence
            </p>
          </div>
          <span className="hidden rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs text-violet-700 sm:inline-block">
            Param 2 Embedding integration
          </span>
        </div>

        <div className="flex max-w-full items-center gap-2 overflow-x-auto">
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onTabChange(tab.key)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-[#211d35] text-white"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                {tab.label}
                {tab.key === "conflicts" && hasConflictAlert && (
                  <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 align-middle" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

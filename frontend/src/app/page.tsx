"use client";

import React, { useCallback, useEffect, useState } from "react";
import ClusterRadarTab from "@/components/ClusterRadarTab";
import ConflictAuditTab from "@/components/ConflictAuditTab";
import CrossScriptPanel from "@/components/CrossScriptPanel";
import DivergenceAlert from "@/components/DivergenceAlert";
import EvalBenchmarksTab from "@/components/EvalBenchmarksTab";
import Header from "@/components/Header";
import InsightsSidebar from "@/components/InsightsSidebar";
import MatryoshkaPanel from "@/components/MatryoshkaPanel";
import QueryIntake, { SAMPLE_QUERIES } from "@/components/QueryIntake";
import RankedClauseList from "@/components/RankedClauseList";
import SemanticMap2D from "@/components/SemanticMap2D";
import {
  analyzeQuery,
  fetchClusters,
  fetchConflicts,
  fetchEvalMetrics,
  fetchHealth,
  fetchSources,
} from "@/lib/api";
import {
  MOCK_CLUSTERS,
  MOCK_CONFLICTS,
  mockAnalyze,
} from "@/lib/mockFixtures";
import type {
  AnalyzeResponse,
  ClustersResponse,
  ConflictsResponse,
  DataSourceMode,
  EvalMetricsResponse,
  HealthResponse,
  MatryoshkaDim,
  SourcesResponse,
  TabKey,
} from "@/lib/types";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabKey>("triage");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [dataMode, setDataMode] = useState<DataSourceMode>("mock");

  const [query, setQuery] = useState<string>("");
  const [activeDim, setActiveDim] = useState<MatryoshkaDim>(2048);
  const [clarifications, setClarifications] = useState<Record<string, string>>({});

  const [triageResult, setTriageResult] = useState<AnalyzeResponse | null>(null);
  const [triageLoading, setTriageLoading] = useState<boolean>(false);
  const [triageError, setTriageError] = useState<string | null>(null);

  const [clustersData, setClustersData] = useState<ClustersResponse | null>(null);
  const [clustersLoading, setClustersLoading] = useState<boolean>(false);
  const [clustersError, setClustersError] = useState<string | null>(null);

  const [conflictsData, setConflictsData] = useState<ConflictsResponse | null>(null);
  const [conflictsLoading, setConflictsLoading] = useState<boolean>(false);
  const [conflictsError, setConflictsError] = useState<string | null>(null);

  const [evalData, setEvalData] = useState<EvalMetricsResponse | null>(null);
  const [evalLoading, setEvalLoading] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const [sourcesData, setSourcesData] = useState<SourcesResponse | null>(null);

  const runAnalyze = useCallback(
    async (
      overrideQuery?: string,
      overrideDim?: MatryoshkaDim,
      overrideMode?: DataSourceMode,
      overrideClarifications?: Record<string, string>
    ) => {
      const q = (overrideQuery ?? query).trim();
      const dim = overrideDim ?? activeDim;
      const modeToUse = overrideMode ?? dataMode;
      const clarToUse = overrideClarifications ?? clarifications;
      if (q.length < 2) return;

      setTriageLoading(true);
      setTriageError(null);

      if (modeToUse === "mock") {
        const res = mockAnalyze(q, dim, clarToUse);
        setTriageResult(res);
        setTriageLoading(false);
        return;
      }

      try {
        const res = await analyzeQuery(q, dim, 6, clarToUse);
        setTriageResult({ ...res, data_mode: "live" });
      } catch (err) {
        setTriageError(
          err instanceof Error
            ? err.message
            : "Failed to reach NiyamSetu backend."
        );
      } finally {
        setTriageLoading(false);
      }
    },
    [query, activeDim, dataMode, clarifications]
  );

  useEffect(() => {
    fetchHealth()
      .then((h) => {
        setHealth(h);
        if (h.model_loaded && h.cache_loaded) {
          setDataMode("live");
        }
      })
      .catch(() => {
        setHealth(null);
      });
    fetchSources()
      .then(setSourcesData)
      .catch(() => {
        setSourcesData(null);
      });
  }, []);

  useEffect(() => {
    if (activeTab === "clusters") {
      if (dataMode === "mock") {
        setClustersData(MOCK_CLUSTERS);
        setClustersError(null);
      } else if (!clustersData && !clustersLoading) {
        setClustersLoading(true);
        setClustersError(null);
        fetchClusters()
          .then(setClustersData)
          .catch((err) =>
            setClustersError(
              err instanceof Error ? err.message : "Failed to load clusters"
            )
          )
          .finally(() => setClustersLoading(false));
      }
    }

    if (activeTab === "conflicts") {
      if (dataMode === "mock") {
        setConflictsData(MOCK_CONFLICTS);
        setConflictsError(null);
      } else if (!conflictsData && !conflictsLoading) {
        setConflictsLoading(true);
        setConflictsError(null);
        fetchConflicts()
          .then(setConflictsData)
          .catch((err) =>
            setConflictsError(
              err instanceof Error ? err.message : "Failed to load conflicts"
            )
          )
          .finally(() => setConflictsLoading(false));
      }
    }

    if (activeTab === "eval" && !evalData && !evalLoading) {
      setEvalLoading(true);
      setEvalError(null);
      fetchEvalMetrics()
        .then(setEvalData)
        .catch((err) =>
          setEvalError(
            err instanceof Error ? err.message : "Failed to load eval metrics"
          )
        )
        .finally(() => setEvalLoading(false));
    }
  }, [
    activeTab,
    dataMode,
    clustersData,
    clustersLoading,
    conflictsData,
    conflictsLoading,
    evalData,
    evalLoading,
  ]);

  const handleSelectDim = (newDim: MatryoshkaDim) => {
    setActiveDim(newDim);
    if (query.trim().length >= 2) {
      runAnalyze(query, newDim, dataMode);
    }
  };

  const handleModeChange = (nextMode: DataSourceMode) => {
    setDataMode(nextMode);
    setClustersData(null);
    setConflictsData(null);
    if (query.trim().length >= 2) {
      runAnalyze(query, activeDim, nextMode);
    }
  };

  const handleRouteToTriage = (nextQuery: string) => {
    setQuery(nextQuery);
    setClarifications({});
    setActiveTab("triage");
    runAnalyze(nextQuery, activeDim, dataMode, {});
  };

  const handleApplyClarifications = (nextClarifications: Record<string, string>) => {
    setClarifications(nextClarifications);
    runAnalyze(query, activeDim, dataMode, nextClarifications);
  };

  const engineReady = Boolean(health?.model_loaded && health?.cache_loaded);

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-[#111827]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        health={health}
        hasConflictAlert={Boolean(triageResult?.divergence_alert?.triggered)}
      />

      {activeTab === "triage" && (
        <>
          {/* Spacious Centered Hero */}
          <section className="relative isolate overflow-hidden px-5 pb-12 pt-16 sm:pt-20 text-center">
            <div className="pointer-events-none absolute left-1/2 top-20 -z-10 h-80 w-[700px] -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-100 via-indigo-50 to-sky-100 opacity-70 blur-[85px]" />

            <div className="relative mx-auto max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs text-gray-600 shadow-sm">
                <span
                  className={`h-2 w-2 rounded-full ${
                    engineReady ? "bg-green-500" : "bg-emerald-500"
                  }`}
                />
                Multilingual Civic Intelligence Workspace
              </span>

              <h1 className="mt-8 text-4xl font-semibold leading-tight tracking-tight text-[#111827] sm:text-6xl">
                Cross-Lingual Civic
                <br />
                <span className="bg-gradient-to-r from-violet-600 to-blue-500 bg-clip-text text-transparent">
                  Grievance &amp; Policy Audit
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-gray-500 sm:text-base">
                Find relevant original policy passages and potential exceptions.
                Explore similar grievances across languages without generated
                answers.
              </p>
            </div>

            {/* Clean Data Source & Dimension Bar */}
            <div className="relative mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-between gap-3 text-left">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                  dataMode === "mock"
                    ? "bg-amber-50 text-amber-800"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {dataMode === "mock"
                  ? "Synthetic demo · no model calls"
                  : "Live API · Param2-Embedding-1.4B"}
              </span>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                <label htmlFor="data-source" className="font-medium">
                  Data source
                </label>
                <select
                  id="data-source"
                  value={dataMode}
                  onChange={(e) =>
                    handleModeChange(e.target.value as DataSourceMode)
                  }
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-slate-800"
                >
                  <option value="mock">Mock Demo</option>
                  <option value="live">Live API</option>
                </select>

                <label htmlFor="requested-dim" className="font-medium">
                  Requested dimension
                </label>
                <select
                  id="requested-dim"
                  value={activeDim}
                  onChange={(e) =>
                    handleSelectDim(Number(e.target.value) as MatryoshkaDim)
                  }
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-slate-800"
                >
                  <option value={256}>256d</option>
                  <option value={512}>512d</option>
                  <option value={2048}>2048d</option>
                </select>
              </div>
            </div>

            {dataMode === "live" && health && !engineReady && (
              <div className="mx-auto mt-4 max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs text-amber-900">
                <strong>Waiting for Param2-Embedding-1.4B auth:</strong>{" "}
                {health.setup_hint ||
                  "Set HF_TOKEN or PARAM_API_BASE_URL in backend/.env."}
              </div>
            )}

            {/* Spacious Centered Query Box + Sample Pills */}
            <QueryIntake
              query={query}
              onQueryChange={(val) => {
                setQuery(val);
                setClarifications({});
              }}
              onSubmit={(q) => {
                setClarifications({});
                runAnalyze(q, activeDim, dataMode, {});
              }}
              loading={triageLoading}
              activeDim={activeDim}
              preprocessing={triageResult?.preprocessing}
            />
          </section>

          {triageError && (
            <div
              role="alert"
              className="mx-auto mb-6 max-w-3xl rounded-xl bg-rose-50 p-4 text-sm text-rose-800"
            >
              {triageError}
            </div>
          )}

          {/* Spacious 2-Column Workspace */}
          <section className="mx-auto w-full max-w-7xl px-6 pb-16 pt-2 flex-1">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
              {/* Left Column */}
              <div className="space-y-6">
                {triageResult ? (
                  <>
                    <DivergenceAlert
                      exceptionTrap={triageResult.exception_trap}
                      divergenceAlert={triageResult.divergence_alert}
                      onInspectConflictsTab={() => setActiveTab("conflicts")}
                    />
                    <RankedClauseList
                      analysis={triageResult}
                      queryDisplay={triageResult.preprocessing.nfc_normalized}
                      detectedScript={triageResult.preprocessing.detected_script}
                      clauses={triageResult.ranked_clauses}
                      activeDim={activeDim}
                    />
                  </>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-xl font-semibold text-[#111827]">
                        Ranked Clause Matches
                      </h2>
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                        {activeDim}d reported
                      </span>
                    </div>
                    <div className="card-surface p-8 text-center text-sm text-gray-500">
                      {triageLoading
                        ? "Analyzing…"
                        : "Select a sample query above and click Analyze & Route to see ranked passages."}
                    </div>
                  </div>
                )}

                <CrossScriptPanel mode={dataMode} dimension={activeDim} />
              </div>

              {/* Right Column: Intelligence Panel */}
              <aside className="space-y-6">
                <h2 className="text-xl font-semibold text-[#111827]">
                  Intelligence Panel
                </h2>

                {triageResult ? (
                  <>
                    <MatryoshkaPanel
                      activeDim={activeDim}
                      onSelectDim={handleSelectDim}
                      metrics={triageResult.matryoshka_metrics}
                      embedLatencyMs={triageResult.embed_latency_ms}
                      stage1LatencyMs={triageResult.stage1_latency_ms}
                      stage2LatencyMs={triageResult.stage2_latency_ms}
                      stage1Cluster={triageResult.stage1_cluster}
                      loading={triageLoading}
                      isMock={triageResult.data_mode === "mock"}
                    />
                    <InsightsSidebar
                      data={triageResult}
                      loading={triageLoading}
                      onApplyClarifications={handleApplyClarifications}
                    />
                    <SemanticMap2D
                      points={triageResult.semantic_map_2d}
                      isMock={triageResult.data_mode === "mock"}
                    />
                  </>
                ) : (
                  <>
                    <section className="card-surface p-6">
                      <h3 className="text-base font-semibold">Matryoshka funnel</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Awaiting analysis
                      </p>
                      <div className="mt-5 space-y-4">
                        <div className="flex justify-between text-xs">
                          <span>Fast candidate retrieval</span>
                          <span className="font-mono text-violet-700">256d</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100" />
                        <div className="flex justify-between text-xs">
                          <span>Precision audit</span>
                          <span className="font-mono text-violet-700">
                            {activeDim}d
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100" />
                      </div>
                    </section>

                    <section className="card-surface border-rose-200 p-6">
                      <h3 className="text-base font-semibold">
                        Policy Exception Shield
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Potential exclusion clauses · review required
                      </p>
                      <p className="mt-3 text-xs text-slate-500">
                        Awaiting analysis.
                      </p>
                    </section>

                    <section className="card-surface p-6">
                      <h3 className="text-base font-semibold">
                        Department Routing
                      </h3>
                      <p className="mt-3 text-xs text-slate-500">
                        No department recommendation available.
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        No complaint is automatically submitted.
                      </p>
                    </section>

                    <section className="card-surface p-6">
                      <h3 className="text-base font-semibold">
                        Missing Information
                      </h3>
                      <p className="mt-3 text-xs text-slate-500">
                        Analyze a query to check missing information.
                      </p>
                    </section>

                    <section className="card-surface p-6">
                      <h3 className="text-base font-semibold">
                        Civic grievance cluster
                      </h3>
                      <p className="mt-3 text-xs text-slate-500">
                        Analyze a sample query to explore duplicate clusters.
                      </p>
                    </section>
                  </>
                )}
              </aside>
            </div>
          </section>
        </>
      )}

      {activeTab === "conflicts" && (
        <section className="mx-auto w-full max-w-7xl px-6 py-10 flex-1">
          <ConflictAuditTab
            data={conflictsData}
            amendments={triageResult?.amendments}
            loading={conflictsLoading}
            error={conflictsError}
            onTestSchemeInTriage={handleRouteToTriage}
          />
        </section>
      )}

      {activeTab === "clusters" && (
        <section className="mx-auto w-full max-w-7xl px-6 py-10 flex-1">
          <ClusterRadarTab
            data={clustersData}
            loading={clustersLoading}
            error={clustersError}
            onInspectClusterInTriage={handleRouteToTriage}
          />
        </section>
      )}

      {activeTab === "eval" && (
        <section className="mx-auto w-full max-w-7xl px-6 py-10 flex-1">
          <EvalBenchmarksTab
            data={evalData}
            loading={evalLoading}
            error={evalError}
          />
        </section>
      )}

      <footer className="mx-auto w-full max-w-7xl border-t border-gray-200 px-6 py-8 text-center">
        {sourcesData && sourcesData.sources.length > 0 && (
          <div className="mb-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Integrated Official Government Databases ({sourcesData.total_databases} Portals · {sourcesData.total_passages} Passages · {sourcesData.total_clauses} Clauses)
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {sourcesData.sources.map((src) => (
                <a
                  key={src.source_key}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      src.last_http_status === 200
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    }`}
                  />
                  <span>{src.name}</span>
                  <span className="text-[10px] text-gray-400">↗</span>
                </a>
              ))}
            </div>
          </div>
        )}
        <p className="text-sm font-semibold">NiyamSetu ◈</p>
        <p className="mt-2 text-xs text-gray-500">
          bharatgenai/Param2-Embedding-1.4B · No LLM-generated answers ·
          Retrieved policy passages require verification.
        </p>
      </footer>
    </div>
  );
}

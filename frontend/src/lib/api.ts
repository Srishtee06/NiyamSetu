import type {
  AnalyzeResponse,
  ClustersResponse,
  ConflictsResponse,
  EvalMetricsResponse,
  HealthResponse,
  MatryoshkaDim,
  SourcesResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) {
        detail = String(errBody.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/health");
}

export function analyzeQuery(
  query: string,
  dimension: MatryoshkaDim,
  topK = 6,
  clarifications: Record<string, string> = {}
): Promise<AnalyzeResponse> {
  return apiFetch<AnalyzeResponse>("/api/analyze", {
    method: "POST",
    body: JSON.stringify({ query, dimension, top_k: topK, clarifications }),
  });
}

export function fetchClusters(): Promise<ClustersResponse> {
  return apiFetch<ClustersResponse>("/api/clusters");
}

export function fetchConflicts(): Promise<ConflictsResponse> {
  return apiFetch<ConflictsResponse>("/api/conflicts");
}

export function fetchEvalMetrics(): Promise<EvalMetricsResponse> {
  return apiFetch<EvalMetricsResponse>("/api/eval-metrics");
}

export function fetchSources(): Promise<SourcesResponse> {
  return apiFetch<SourcesResponse>("/api/sources");
}

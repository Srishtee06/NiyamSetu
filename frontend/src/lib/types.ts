export type TabKey = "triage" | "conflicts" | "clusters" | "eval";

export type MatryoshkaDim = 256 | 512 | 1024 | 2048;

export type DataSourceMode = "live" | "mock";

export interface TransliteratedToken {
  source: string;
  devanagari: string;
}

export interface PreprocessingInfo {
  original_text: string;
  nfc_normalized: string;
  detected_script: string;
  transliterated_devanagari: string;
  normalized_query_for_embedding: string;
  matched_transliterations: TransliteratedToken[];
}

export interface HighlightSpan {
  start: number;
  end: number;
  matched_text: string;
  concept_label: string;
}

export interface RankedClause {
  rank: number;
  clause_id: string;
  passage_id: string;
  scheme: string;
  source_id: string;
  source_name: string;
  source_type: string;
  language: string;
  effective_date: string;
  url?: string | null;
  text: string;
  clause_type: "ELIGIBILITY / RULE" | "EXCEPTION / DISQUALIFIER";
  status_pill:
    | "Eligible Clause"
    | "Exception / Disqualifier"
    | "Conflicting Circular"
    | "Near Miss";
  score: number;
  scores_by_dim: Record<string, number>;
  highlights: HighlightSpan[];
}

export interface ExceptionTrapAlert {
  triggered: boolean;
  threshold: number;
  highest_exception_score: number;
  clause_id: string;
  source_name: string;
  clause_text: string;
  language: string;
  summary: string;
}

export interface TriangulationSide {
  clause_id: string;
  passage_id: string;
  source_id: string;
  source_name: string;
  source_type: string;
  language: string;
  text: string;
  query_similarity: number;
}

export interface DivergenceAlert {
  triggered: boolean;
  scheme: string;
  source_a: TriangulationSide;
  source_b: TriangulationSide;
  inter_clause_similarity: number;
  query_threshold: number;
  divergence_threshold: number;
  summary: string;
}

export interface MatchedGrievanceSample {
  id: string;
  language: string;
  ward: string;
  text: string;
  similarity_256d: number;
}

export interface Stage1ClusterMatch {
  matched: boolean;
  cluster_id: string;
  cluster_title: string;
  ward: string;
  threshold: number;
  matched_count: number;
  total_cluster_size: number;
  top_similarity_256d: number;
  language_breakdown: Record<string, number>;
  sample_complaints: MatchedGrievanceSample[];
}

export interface MatryoshkaMetricPoint {
  dim: number;
  latency_ms: number;
  top1_score: number;
  top3_avg_score: number;
}

export interface SemanticPoint2D {
  id: string;
  label: string;
  language: string;
  kind: "query" | "clause" | "grievance";
  scheme: string;
  clause_type?: string | null;
  x: number;
  y: number;
  score?: number | null;
}

export type MissingFieldKey =
  | "city"
  | "district"
  | "ward_number"
  | "duration"
  | "scheme_name";

export interface MissingFieldSpec {
  key: MissingFieldKey;
  label: string;
  prompt: string;
  input_type: "text" | "number";
  placeholder: string;
}

export interface RoutingRecommendation {
  department: string;
  category: string;
  score?: number | null;
}

export interface AmendmentRecord {
  id: string;
  title: string;
  gr_number?: string | null;
  published_date?: string | null;
  effective_date?: string | null;
  reference?: string | null;
}

export interface AnalyzeResponse {
  model_id: string;
  active_dim: number;
  total_latency_ms: number;
  embed_latency_ms: number;
  stage1_latency_ms: number;
  stage2_latency_ms: number;
  preprocessing: PreprocessingInfo;
  routing?: RoutingRecommendation | null;
  missing_hints: string[];
  missing_fields?: MissingFieldSpec[];
  applied_clarifications?: Record<string, string>;
  amendments: AmendmentRecord[];
  stage1_cluster: Stage1ClusterMatch;
  exception_trap?: ExceptionTrapAlert | null;
  divergence_alert?: DivergenceAlert | null;
  ranked_clauses: RankedClause[];
  matryoshka_metrics: MatryoshkaMetricPoint[];
  semantic_map_2d: SemanticPoint2D[];
  data_mode?: DataSourceMode;
}

export interface ClusterDetail {
  cluster_id: string;
  cluster_title: string;
  ward: string;
  total_complaints: number;
  avg_intra_similarity_256d: number;
  language_breakdown: Record<string, number>;
  deduplication_savings_pct: number;
  representative_complaint: string;
  complaints: MatchedGrievanceSample[];
}

export interface ClustersResponse {
  model_id: string;
  clustering_dim: number;
  similarity_threshold: number;
  total_grievances: number;
  total_clusters: number;
  overall_dedup_reduction_pct: number;
  clusters: ClusterDetail[];
}

export interface ConflictPair {
  conflict_id: string;
  scheme: string;
  clause_a: TriangulationSide;
  clause_b: TriangulationSide;
  inter_clause_similarity: number;
  divergence_gap: number;
  audit_note: string;
}

export interface ConflictsResponse {
  model_id: string;
  divergence_threshold: number;
  total_clauses_indexed: number;
  conflicts: ConflictPair[];
}

export interface EvalDimensionBenchmark {
  dim: number;
  recall_at_1: number;
  recall_at_3: number;
  mrr: number;
  avg_retrieval_latency_ms: number;
  score_retention_pct: number;
}

export interface EvalQueryResult {
  query_id: string;
  query: string;
  language: string;
  top1_passage_id: string;
  top3_passage_ids: string[];
  expected_passage_ids: string[];
  hit_at_1: boolean;
  hit_at_3: boolean;
  reciprocal_rank: number;
  cluster_hit: boolean;
  exception_detected: boolean;
  expects_exception_trap: boolean;
}

export interface EvalMetricsResponse {
  model_id: string;
  eval_queries_count: number;
  corpus_clauses_count: number;
  grievances_count: number;
  recall_at_1: number;
  recall_at_3: number;
  mrr: number;
  cluster_purity_256d: number;
  exception_trap_detection_rate: number;
  dimension_benchmarks: EvalDimensionBenchmark[];
  per_language_recall_at_3: Record<string, number>;
  sample_results: EvalQueryResult[];
}

export interface HealthResponse {
  status: string;
  model_id: string;
  zero_secondary_models: boolean;
  embedding_backend: string;
  model_loaded: boolean;
  cache_loaded: boolean;
  corpus_passages_count: number;
  corpus_clauses_count: number;
  grievances_count: number;
  eval_queries_count: number;
  setup_hint?: string | null;
}

export interface SourceRegistryEntry {
  source_key: string;
  name: string;
  url: string;
  authority: string;
  domain: string;
  ingest_status: string;
  notes: string;
  last_checked_at?: string | null;
  last_http_status?: number | null;
  extracted_lines_count?: number | null;
}

export interface SourcesResponse {
  total_databases: number;
  total_passages: number;
  total_clauses: number;
  sources: SourceRegistryEntry[];
}

export interface ImportedMetricRow {
  dimensions: number;
  queries: number;
  recall_at_1: number;
  recall_at_3: number;
  mrr: number;
  cluster_purity?: number;
  latency_ms?: number;
}

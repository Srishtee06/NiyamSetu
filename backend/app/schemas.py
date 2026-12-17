from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1500)
    dimension: Literal[256, 512, 1024, 2048] = 2048
    top_k: int = Field(default=6, ge=1, le=20)
    clarifications: dict[str, str] = Field(default_factory=dict)


class MissingFieldSpec(BaseModel):
    key: Literal["city", "district", "ward_number", "duration", "scheme_name"]
    label: str
    prompt: str
    input_type: Literal["text", "number"]
    placeholder: str


class TransliteratedToken(BaseModel):
    source: str
    devanagari: str


class PreprocessingInfo(BaseModel):
    original_text: str
    nfc_normalized: str
    detected_script: str
    transliterated_devanagari: str
    normalized_query_for_embedding: str
    matched_transliterations: list[TransliteratedToken]


class HighlightSpan(BaseModel):
    start: int
    end: int
    matched_text: str
    concept_label: str


class RankedClause(BaseModel):
    rank: int
    clause_id: str
    passage_id: str
    scheme: str
    source_id: str
    source_name: str
    source_type: str
    language: str
    effective_date: str
    url: Optional[str] = None
    text: str
    clause_type: Literal["ELIGIBILITY / RULE", "EXCEPTION / DISQUALIFIER"]
    status_pill: Literal[
        "Eligible Clause",
        "Exception / Disqualifier",
        "Conflicting Circular",
        "Near Miss",
    ]
    score: float
    scores_by_dim: dict[str, float]
    highlights: list[HighlightSpan]


class ExceptionTrapAlert(BaseModel):
    triggered: bool
    threshold: float
    highest_exception_score: float
    clause_id: str
    source_name: str
    clause_text: str
    language: str
    summary: str


class TriangulationSide(BaseModel):
    clause_id: str
    passage_id: str
    source_id: str
    source_name: str
    source_type: str
    language: str
    text: str
    query_similarity: float


class DivergenceAlert(BaseModel):
    triggered: bool
    scheme: str
    source_a: TriangulationSide
    source_b: TriangulationSide
    inter_clause_similarity: float
    query_threshold: float
    divergence_threshold: float
    summary: str


class MatchedGrievanceSample(BaseModel):
    id: str
    language: str
    ward: str
    text: str
    similarity_256d: float


class Stage1ClusterMatch(BaseModel):
    matched: bool
    cluster_id: str
    cluster_title: str
    ward: str
    threshold: float
    matched_count: int
    total_cluster_size: int
    top_similarity_256d: float
    language_breakdown: dict[str, int]
    sample_complaints: list[MatchedGrievanceSample]


class MatryoshkaMetricPoint(BaseModel):
    dim: int
    latency_ms: float
    top1_score: float
    top3_avg_score: float


class SemanticPoint2D(BaseModel):
    id: str
    label: str
    language: str
    kind: Literal["query", "clause", "grievance"]
    scheme: str
    clause_type: Optional[str] = None
    x: float
    y: float
    score: Optional[float] = None


class RoutingRecommendation(BaseModel):
    department: str
    category: str
    score: Optional[float] = None


class AmendmentRecord(BaseModel):
    id: str
    title: str
    gr_number: Optional[str] = None
    published_date: Optional[str] = None
    effective_date: Optional[str] = None
    reference: Optional[str] = None


class AnalyzeResponse(BaseModel):
    model_id: str
    active_dim: int
    total_latency_ms: float
    embed_latency_ms: float
    stage1_latency_ms: float
    stage2_latency_ms: float
    preprocessing: PreprocessingInfo
    routing: Optional[RoutingRecommendation] = None
    missing_hints: list[str] = Field(default_factory=list)
    missing_fields: list[MissingFieldSpec] = Field(default_factory=list)
    applied_clarifications: dict[str, str] = Field(default_factory=dict)
    amendments: list[AmendmentRecord] = Field(default_factory=list)
    stage1_cluster: Stage1ClusterMatch
    exception_trap: Optional[ExceptionTrapAlert] = None
    divergence_alert: Optional[DivergenceAlert] = None
    ranked_clauses: list[RankedClause]
    matryoshka_metrics: list[MatryoshkaMetricPoint]
    semantic_map_2d: list[SemanticPoint2D]


class ClusterDetail(BaseModel):
    cluster_id: str
    cluster_title: str
    ward: str
    total_complaints: int
    avg_intra_similarity_256d: float
    language_breakdown: dict[str, int]
    deduplication_savings_pct: float
    representative_complaint: str
    complaints: list[MatchedGrievanceSample]


class ClustersResponse(BaseModel):
    model_id: str
    clustering_dim: int
    similarity_threshold: float
    total_grievances: int
    total_clusters: int
    overall_dedup_reduction_pct: float
    clusters: list[ClusterDetail]


class ConflictPair(BaseModel):
    conflict_id: str
    scheme: str
    clause_a: TriangulationSide
    clause_b: TriangulationSide
    inter_clause_similarity: float
    divergence_gap: float
    audit_note: str


class ConflictsResponse(BaseModel):
    model_id: str
    divergence_threshold: float
    total_clauses_indexed: int
    conflicts: list[ConflictPair]


class EvalDimensionBenchmark(BaseModel):
    dim: int
    recall_at_1: float
    recall_at_3: float
    mrr: float
    avg_retrieval_latency_ms: float
    score_retention_pct: float


class EvalQueryResult(BaseModel):
    query_id: str
    query: str
    language: str
    top1_passage_id: str
    top3_passage_ids: list[str]
    expected_passage_ids: list[str]
    hit_at_1: bool
    hit_at_3: bool
    reciprocal_rank: float
    cluster_hit: bool
    exception_detected: bool
    expects_exception_trap: bool


class EvalMetricsResponse(BaseModel):
    model_id: str
    eval_queries_count: int
    corpus_clauses_count: int
    grievances_count: int
    recall_at_1: float
    recall_at_3: float
    mrr: float
    cluster_purity_256d: float
    exception_trap_detection_rate: float
    dimension_benchmarks: list[EvalDimensionBenchmark]
    per_language_recall_at_3: dict[str, float]
    sample_results: list[EvalQueryResult]


class HealthResponse(BaseModel):
    status: str
    model_id: str
    zero_secondary_models: bool
    embedding_backend: str
    model_loaded: bool
    cache_loaded: bool
    corpus_passages_count: int
    corpus_clauses_count: int
    grievances_count: int
    eval_queries_count: int
    setup_hint: Optional[str] = None


class SourceRegistryEntry(BaseModel):
    source_key: str
    name: str
    url: str
    authority: str
    domain: str
    ingest_status: str
    notes: str
    last_checked_at: Optional[str] = None
    last_http_status: Optional[int] = None
    extracted_lines_count: Optional[int] = None


class SourcesResponse(BaseModel):
    total_databases: int
    total_passages: int
    total_clauses: int
    sources: list[SourceRegistryEntry]

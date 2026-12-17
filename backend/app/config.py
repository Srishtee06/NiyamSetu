from __future__ import annotations

import os
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from pydantic import Field
from pydantic_settings import BaseSettings

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"

load_dotenv(BACKEND_DIR / ".env")

# STRICT COMPLIANCE GUARDRAIL:
# bharatgenai/Param2-Embedding-1.4B MUST be the sole AI/ML model anywhere in NiyamSetu.
ALLOWED_MODEL_ID = "bharatgenai/Param2-Embedding-1.4B"
NATIVE_EMBEDDING_DIM = 2048
MATRYOSHKA_DIMS = (256, 512, 1024, 2048)

STAGE1_CLUSTER_DIM = 256
STAGE1_CLUSTER_THRESHOLD = 0.84
EXCEPTION_TRAP_THRESHOLD = 0.74
TRIANGULATION_QUERY_THRESHOLD = 0.76
TRIANGULATION_DIVERGENCE_THRESHOLD = 0.52


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables."""

    hf_token: str = Field(default_factory=lambda: os.getenv("HF_TOKEN", ""))
    embedding_backend: Literal["auto", "huggingface", "param_api"] = Field(
        default_factory=lambda: os.getenv("EMBEDDING_BACKEND", "auto")  # type: ignore[arg-type]
    )
    param_api_base_url: str = Field(default_factory=lambda: os.getenv("PARAM_API_BASE_URL", ""))
    param_api_key: str = Field(default_factory=lambda: os.getenv("PARAM_API_KEY", ""))
    torch_device: str = Field(default_factory=lambda: os.getenv("TORCH_DEVICE", "auto"))
    host: str = Field(default_factory=lambda: os.getenv("HOST", "0.0.0.0"))
    port: int = Field(default_factory=lambda: int(os.getenv("PORT", "8000")))
    cors_origins: str = Field(
        default_factory=lambda: os.getenv(
            "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
        )
    )

    corpus_path: Path = DATA_DIR / "corpus.json"
    grievances_path: Path = DATA_DIR / "grievances_db.json"
    eval_queries_path: Path = DATA_DIR / "queries_eval.json"
    sources_registry_path: Path = DATA_DIR / "sources_registry.json"
    cache_path: Path = DATA_DIR / "embeddings_cache.npz"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()

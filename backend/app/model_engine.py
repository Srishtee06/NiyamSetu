from __future__ import annotations

import logging
import time
from typing import Optional

import httpx
import numpy as np

from .config import ALLOWED_MODEL_ID, MATRYOSHKA_DIMS, NATIVE_EMBEDDING_DIM, settings

logger = logging.getLogger("niyamsetu.model_engine")

RETRIEVAL_QUERY_INSTRUCTION = (
    "Retrieve relevant government resolution clauses, scheme eligibility rules, "
    "exceptions, and municipal civic charters"
)


def validate_exclusive_model(model_id: str) -> None:
    """
    STRICT COMPLIANCE GUARDRAIL:
    Enforces that bharatgenai/Param2-Embedding-1.4B is the ONLY AI/ML model
    ever loaded or invoked inside NiyamSetu.
    """
    if model_id != ALLOWED_MODEL_ID:
        raise ValueError(
            f"Compliance violation: Only '{ALLOWED_MODEL_ID}' is permitted, got '{model_id}'."
        )


def l2_normalize(vectors: np.ndarray) -> np.ndarray:
    """Deterministically L2-normalize 1D or 2D float32 numpy arrays."""
    arr = np.asarray(vectors, dtype=np.float32)
    if arr.ndim == 1:
        norm = float(np.linalg.norm(arr))
        return arr / max(norm, 1e-12)
    norms = np.linalg.norm(arr, axis=-1, keepdims=True)
    norms = np.maximum(norms, 1e-12)
    return arr / norms


def slice_matryoshka(vectors: np.ndarray, dim: int) -> np.ndarray:
    """
    Matryoshka representation slicing: truncate 2048-d Param2-Embedding-1.4B
    vectors to `dim` in {256, 512, 1024, 2048} and L2-normalize.
    """
    if dim not in MATRYOSHKA_DIMS:
        raise ValueError(f"Unsupported Matryoshka dimension {dim}. Allowed: {MATRYOSHKA_DIMS}")
    arr = np.asarray(vectors, dtype=np.float32)
    if arr.shape[-1] < dim:
        raise ValueError(f"Vector dimension {arr.shape[-1]} is smaller than requested {dim}")
    if dim == arr.shape[-1]:
        return l2_normalize(arr)
    return l2_normalize(arr[..., :dim])


class Param2EmbeddingEngine:
    """
    Exclusive embedding inference wrapper for bharatgenai/Param2-Embedding-1.4B.

    Supports:
    1. Official Hugging Face `transformers` loading (`trust_remote_code=True`, `token=HF_TOKEN`).
    2. Optional hosted / vLLM OpenAI-compatible `/v1/embeddings` endpoint serving
       exclusively `bharatgenai/Param2-Embedding-1.4B` (via `PARAM_API_BASE_URL` + `PARAM_API_KEY`).
    """

    def __init__(self) -> None:
        validate_exclusive_model(ALLOWED_MODEL_ID)
        self.model_id = ALLOWED_MODEL_ID
        self.tokenizer = None
        self.model = None
        self.device = "cpu"
        self.backend_mode: str = self._resolve_backend_mode()
        self.loaded: bool = False
        self.load_error: Optional[str] = None

    def _resolve_backend_mode(self) -> str:
        if settings.embedding_backend == "param_api":
            return "param_api"
        if settings.embedding_backend == "huggingface":
            return "huggingface"
        if settings.param_api_base_url.strip():
            return "param_api"
        return "huggingface"

    def initialize(self) -> bool:
        """Load the model (or verify hosted Param2-Embedding endpoint)."""
        validate_exclusive_model(self.model_id)

        if self.backend_mode == "param_api":
            if not settings.param_api_base_url.strip():
                self.load_error = (
                    "EMBEDDING_BACKEND=param_api requires PARAM_API_BASE_URL to be set."
                )
                self.loaded = False
                return False
            self.loaded = True
            self.load_error = None
            logger.info(
                "Initialized Param2-Embedding-1.4B remote embedding endpoint: %s",
                settings.param_api_base_url,
            )
            return True

        try:
            import torch
            from transformers import AutoModel, AutoTokenizer

            if settings.torch_device == "auto":
                if torch.cuda.is_available():
                    self.device = "cuda"
                elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
                    self.device = "mps"
                else:
                    self.device = "cpu"
            else:
                self.device = settings.torch_device

            dtype = torch.bfloat16 if self.device == "cuda" else torch.float32
            hf_token = settings.hf_token.strip() or None

            logger.info(
                "Loading %s from Hugging Face on device=%s (trust_remote_code=True)...",
                self.model_id,
                self.device,
            )
            self.tokenizer = AutoTokenizer.from_pretrained(
                self.model_id,
                token=hf_token,
                trust_remote_code=True,
            )
            self.model = AutoModel.from_pretrained(
                self.model_id,
                token=hf_token,
                trust_remote_code=True,
                torch_dtype=dtype,
            )
            self.model = self.model.to(self.device).eval()
            self.loaded = True
            self.load_error = None
            logger.info("Successfully loaded %s.", self.model_id)
            return True
        except Exception as exc:
            self.loaded = False
            self.load_error = str(exc)
            logger.warning("Could not load %s at startup: %s", self.model_id, exc)
            return False

    def _encode_via_hf(
        self,
        texts: list[str],
        instruction: Optional[str] = None,
        batch_size: int = 16,
    ) -> np.ndarray:
        if not self.loaded or self.model is None or self.tokenizer is None:
            raise RuntimeError(
                f"Model '{self.model_id}' is not loaded. "
                f"Details: {self.load_error or 'Initialize with HF_TOKEN or run precompute_embeddings.py'}"
            )

        import torch

        all_vecs: list[np.ndarray] = []
        with torch.no_grad():
            for start in range(0, len(texts), batch_size):
                batch = texts[start : start + batch_size]
                if instruction:
                    vecs = self.model.encode(
                        batch,
                        self.tokenizer,
                        instruction=instruction,
                    )
                else:
                    vecs = self.model.encode(batch, self.tokenizer)

                if hasattr(vecs, "detach"):
                    vecs = vecs.detach().cpu().float().numpy()
                else:
                    vecs = np.asarray(vecs, dtype=np.float32)

                all_vecs.append(vecs)

        stacked = np.vstack(all_vecs)
        if stacked.shape[1] != NATIVE_EMBEDDING_DIM:
            raise RuntimeError(
                f"Unexpected embedding dim {stacked.shape[1]}; expected {NATIVE_EMBEDDING_DIM}."
            )
        return l2_normalize(stacked)

    def _encode_via_param_api(
        self,
        texts: list[str],
        instruction: Optional[str] = None,
        batch_size: int = 32,
    ) -> np.ndarray:
        validate_exclusive_model(self.model_id)
        base = settings.param_api_base_url.rstrip("/")
        url = f"{base}/embeddings" if not base.endswith("/embeddings") else base
        headers = {"Content-Type": "application/json"}
        if settings.param_api_key.strip():
            headers["Authorization"] = f"Bearer {settings.param_api_key.strip()}"

        all_vecs: list[np.ndarray] = []
        with httpx.Client(timeout=60.0) as client:
            for start in range(0, len(texts), batch_size):
                batch = texts[start : start + batch_size]
                payload: dict[str, object] = {
                    "model": self.model_id,
                    "input": batch,
                }
                if instruction:
                    payload["instruction"] = instruction

                resp = client.post(url, headers=headers, json=payload)
                if resp.status_code == 422 and instruction:
                    # Fallback if server expects inline instruction format on standard OpenAI schema
                    formatted = [f"Instruct: {instruction}\nQuery: {t}" for t in batch]
                    resp = client.post(
                        url,
                        headers=headers,
                        json={"model": self.model_id, "input": formatted},
                    )
                resp.raise_for_status()
                body = resp.json()
                data_sorted = sorted(body["data"], key=lambda item: item["index"])
                batch_arr = np.asarray([item["embedding"] for item in data_sorted], dtype=np.float32)
                all_vecs.append(batch_arr)

        stacked = np.vstack(all_vecs)
        return l2_normalize(stacked)

    def encode_queries(self, queries: list[str]) -> tuple[np.ndarray, float]:
        """Embed user queries with retrieval instruction at native 2048-d resolution."""
        t0 = time.perf_counter()
        if self.backend_mode == "param_api":
            vecs = self._encode_via_param_api(queries, instruction=RETRIEVAL_QUERY_INSTRUCTION)
        else:
            vecs = self._encode_via_hf(queries, instruction=RETRIEVAL_QUERY_INSTRUCTION)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        return vecs, elapsed_ms

    def encode_passages(self, passages: list[str]) -> tuple[np.ndarray, float]:
        """Embed GR clauses / citizen grievances as passages (no query instruction)."""
        t0 = time.perf_counter()
        if self.backend_mode == "param_api":
            vecs = self._encode_via_param_api(passages, instruction=None)
        else:
            vecs = self._encode_via_hf(passages, instruction=None)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        return vecs, elapsed_ms

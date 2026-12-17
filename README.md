# NiyamSetu — Cross-Lingual Civic Grievance & Policy Audit

**Built for BharatGen Embeddathon 2026**  
**Exclusive AI Model:** [`bharatgenai/Param2-Embedding-1.4B`](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B) (`Zero LLMs · Zero Secondary Models`)

---

## 1. What It Does & For Whom

**NiyamSetu** is a zero-LLM, deterministic vector-geometry engine that bridges **Indian citizens** (writing in Marathi, Hindi, Hinglish, English, or any of the 22 scheduled Indian languages) with **official Government Resolutions (GRs), Central/State scheme guidelines, and Municipal Civic Charters**—without generative hallucinations.

- **For Citizens:** Ask welfare eligibility or civic grievance questions in everyday language (e.g., Marathi, Hinglish, Tamil, Bengali) and receive exact, source-linked official clauses—including hidden disqualifier/exception traps (such as income-tax payer or pucca-house exclusions) and interactive clarification prompts (e.g., adding *City / Municipality* for `Ward 4`).
- **For Municipal Clerks & Policy Auditors:** Automatically deduplicate multilingual complaint floods at `256-d` (`cos > 0.84`) into unified civic incident clusters, surface State GR vs. Central SOP divergences via zero-LLM Semantic Triangulation (`cos(A, B) < 0.52`), and route grievances to the right department desk.

---

## 2. Architecture & Every Model Call

**Strict Single-Model Rule:** [`bharatgenai/Param2-Embedding-1.4B`](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B) is the **only AI/ML model** anywhere in NiyamSetu (`ALLOWED_MODEL_ID` enforced in `backend/app/config.py` and `backend/app/model_engine.py`). All normalization, Hinglish-to-Devanagari transliteration, Devanagari *purnaviram* (`।`) sentence splitting, exception tagging, Matryoshka truncation, cosine clustering, Semantic Triangulation, bilingual span highlighting, and 2D SVD PCA are 100% deterministic Python/NumPy/TypeScript.

### Complete Inventory of Every Model Call in the Codebase
| File & Function | When Called | Model & Mode | Input | Output |
| :--- | :--- | :--- | :--- | :--- |
| `backend/precompute_embeddings.py` → `engine.encode_passages()` | Offline index build (`embeddings_cache.npz`) | `bharatgenai/Param2-Embedding-1.4B` (passage mode, no query instruction) | `115` sentence-split GR/charter clauses + `120` citizen grievances | `2048-d` L2-normalized vectors |
| `backend/precompute_embeddings.py` → `engine.encode_queries()` | Offline eval index build | `bharatgenai/Param2-Embedding-1.4B` (query mode + retrieval instruction) | `30` multilingual eval queries (`queries_eval.json`) | `2048-d` L2-normalized vectors |
| `backend/app/main.py` (`POST /api/analyze`) → `state.engine.encode_queries()` | Live per citizen query & interactive clarification re-analysis | `bharatgenai/Param2-Embedding-1.4B` (query mode + retrieval instruction) | `1` NFC-normalized (+ Hinglish-transliterated + clarified) query | `2048-d` vector sliced to `256d` / `512d` / `1024d` / `2048d` |
| `backend/compare_keyword_baseline.py` → `engine.encode_queries()` | Offline 22-language benchmark script | `bharatgenai/Param2-Embedding-1.4B` (query mode + retrieval instruction) | `22` native-script scheduled language queries | `2048-d` vectors compared against corpus & TF-IDF keyword baseline |

*(Optional microphone input in the UI uses strictly the client browser's built-in `window.SpeechRecognition` / `webkitSpeechRecognition` OS API—no neural STT model.)*

---

## 3. Integrated Official Government Databases (9 Portals + 3 Official PDFs)

Ingested deterministically via `backend/ingest_sources.py` into `backend/data/sources_registry.json` and `backend/data/corpus.json` (`60` passages → `115` sentence-split clauses):

1. **National Health Authority (PM-JAY / Ayushman Bharat KB)** — `https://supportbeta.nha.gov.in/kb/faq.php?cid=2`
2. **MahaDBT — Aaple Sarkar DBT Portal** — `https://mahadbt.maharashtra.gov.in/`
3. **BMC / MCGM Citizen Portal** — `https://portal.mcgm.gov.in/irj/portal/anonymous`
4. **Majhi Ladki Bahin Yojana — Scheme Information** — `https://ladakibahin.maharashtra.gov.in/scheme_information` (+ official WCD Maharashtra PDF)
5. **Majhi Ladki Bahin Yojana — Required Documents** — `https://ladakibahin.maharashtra.gov.in/required_documents` (+ official WCD Maharashtra PDF)
6. **Maharashtra Government Resolutions (GR) Portal** — `https://gr.maharashtra.gov.in/1145/Government-Resolutions`
7. **PM-KISAN Samman Nidhi Official Portal** — `https://pmkisan.gov.in/Sitemap.aspx` (+ official 24-FAQ PDF)
8. **CPGRAMS Portal** — `https://pgportal.gov.in/` (+ 44-page DARPG CPGRAMS 6.0 User Manual PDF)
9. **CPGRAMS Official FAQ** — `https://pgportal.gov.in/Home/Faq`

---

## 4. Results & Keyword Search Comparison

Full per-query outputs, returned passage IDs, cosine scores, and comparison logs are saved in **[`EVALUATION_RESULTS.md`](EVALUATION_RESULTS.md)** and **[`backend/data/eval_comparison_report.json`](backend/data/eval_comparison_report.json)**.

### A. 30-Query Multilingual Evaluation (`backend/data/queries_eval.json`)
| Metric | `Param2-Embedding-1.4B` (`2048d`) | `Param2-Embedding-1.4B` (`256d`) | Simple Keyword Search | Gain over Keyword |
| :--- | :---: | :---: | :---: | :---: |
| **Recall@1** | **90.0%** (27/30) | **93.3%** (28/30) | 73.3% (22/30) | **+16.7 pts** |
| **Recall@3** | **100.0%** (30/30) | **100.0%** (30/30) | 76.7% (23/30) | **+23.3 pts** |
| **MRR** | **0.9500** | **0.9667** | 0.7444 | **+0.2056** |
| **256d Cluster Purity** | — | **99.17%** (120 grievances → 6 clusters) | N/A | — |
| **Exception Trap Detection** | **81.25%** | — | — | — |

### B. All 22 Scheduled Languages of India (Zero-Shot Cross-Lingual Test)
Tested live against `POST /api/analyze` (`backend/test_22_languages.py`) using native scripts against our English/Marathi/Hindi corpus:

| Metric | `Param2-Embedding-1.4B` | Simple Keyword Search |
| :--- | :---: | :---: |
| **Top-1 Scheme Accuracy** | **22/22 (100.0%)** | 7/22 (31.8%) |
| **Top-3 Scheme Recall@3** | **22/22 (100.0%)** | 7/22 (31.8%) |
| **256d Cluster Match (`CLU-W4-WATER`)** | **22/22 (100.0%)** | — |
| **Avg Live Query Embed Latency (Apple Silicon MPS)** | **132.6 ms** (`~83–127 ms` warm) | — |

### C. Languages Tested
All **22 Scheduled Languages of India** + **Hinglish** + **English**:  
`Assamese`, `Bengali`, `Bodo`, `Dogri`, `Gujarati`, `Hindi`, `Kannada`, `Kashmiri`, `Konkani`, `Maithili`, `Malayalam`, `Manipuri (Meitei Mayek)`, `Marathi`, `Nepali`, `Odia`, `Punjabi (Gurmukhi)`, `Sanskrit`, `Santali (Ol Chiki)`, `Sindhi`, `Tamil`, `Telugu`, and `Urdu` — all passing **22/22 (100.0%)** Top-1 retrieval and Stage-1 clustering. See [`EVALUATION_RESULTS.md`](EVALUATION_RESULTS.md) for every language's query, detected script, returned clause, and cosine score.

---

## 5. How to Run Locally

> **Environment Variables Notice:** Never commit real keys. Copy `backend/.env.example` → `backend/.env` and `frontend/.env.local.example` → `frontend/.env.local`.

### Prerequisites
- Python `3.10+` (`3.11` recommended)
- Node.js `18+` (`v22` recommended)
- A Hugging Face token (`HF_TOKEN`) with access granted on [`bharatgenai/Param2-Embedding-1.4B`](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B) (or a hosted `/v1/embeddings` `PARAM_API_BASE_URL` + `PARAM_API_KEY`).

### 1. Backend Setup & Precomputation
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit backend/.env and set HF_TOKEN=hf_...

# Precompute corpus, grievance, and eval embeddings into data/embeddings_cache.npz
python precompute_embeddings.py

# Run 30-query evaluation, 22-language benchmark, and keyword baseline comparison
python evaluate.py
python compare_keyword_baseline.py

# Start FastAPI backend on http://localhost:8000
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run build
npm run start
```
Open **`http://localhost:3000`**.

### 3. Google Colab (T4 GPU) + `cloudflared` (Alternative)
1. Upload `backend/` to Colab with **T4 GPU**, run `pip install -r backend/requirements.txt` and `export HF_TOKEN=hf_...`.
2. Run `python precompute_embeddings.py && nohup uvicorn app.main:app --host 0.0.0.0 --port 8000 &`.
3. Tunnel port `8000` via `./cloudflared tunnel --url http://localhost:8000` and set `NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local`.

---

## 6. Credits

- **Embedding Model:** [`bharatgenai/Param2-Embedding-1.4B`](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B) by **BharatGen** (anchored at IIT Bombay, backed by the Department of Science & Technology [DST] and the IndiaAI Mission / MeitY, Government of India).
- **Public Policy & Civic Knowledge Sources:** Government of India (DARPG CPGRAMS, Ministry of Agriculture PM-KISAN, National Health Authority PM-JAY, MoHUA PMAY-U) and Government of Maharashtra (WCD Ladki Bahin Yojana, MahaDBT, Maharashtra GR Portal, MCGM/BMC).

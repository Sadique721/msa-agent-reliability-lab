# User Guide — MSA Agent Reliability Lab

## 1. Local Setup (Windows / Linux / macOS — Zero Docker)
Prerequisites verified for local execution:
- Python `>= 3.11` (developed and verified on Python `3.14.7`) with `fastapi`, `uvicorn`, `pydantic`, `pydantic-settings`, `sqlalchemy`, `httpx`, `slowapi`, `pyyaml`, `pytest`
- Node.js `>= 20` (verified on `v24.12.0`, `npm 11.17.0`)

### Install Frontend Dependencies
```powershell
npm --prefix frontend install
```

### Start Backend & Frontend (Non-Destructive Port Detection)
In Terminal 1:
```powershell
python scripts/dev_backend.py
```
In Terminal 2:
```powershell
npm --prefix frontend run dev
```
Both launchers probe ports (`8000`, `5173`) non-destructively and automatically increment if an existing service occupies a port.

## 2. Exploring Demo Mode Without Installing an LLM
1. Click **DEMO** in the top navigation bar.
2. Click **Populate / Refresh Demo Data** (or **Seed Built-In Demo Dataset**).
3. Explore **Feasibility Lab** (Scenario A), **Loop Monitor** (Scenarios B & E), **Instruction Vault** (Scenario C), **Evaluation Studio** (12-category baseline), and **Evidence Center** exports.
4. Switch back to **REAL** at any time—real evaluations and demo fixtures never mix.

## 3. Running Reproducible Tests & Baseline Generation
```powershell
python -m pytest backend/tests -v
npm --prefix frontend run build
npm --prefix frontend run test:run
python scripts/run_baseline.py
python scripts/run_e2e_verification.py
```

## 4. Troubleshooting
- **Ollama shows unreachable:** Verify `OLLAMA_BASE_URL` in `.env` (`.env.example` uses `http://127.0.0.1:11435` where local routed endpoints run, or set `http://127.0.0.1:11434` for standard Ollama). Offline deterministic checks work without any LLM running.
- **Port already in use:** `dev_backend.py` and `dev_frontend.mjs` automatically select the next free port (`+1`) without killing existing services. Update `VITE_API_PROXY_TARGET` if the backend incremented past `8000`.

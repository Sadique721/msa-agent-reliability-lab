# Threat Model (`THREAT_MODEL.md`)

## Trust Boundaries
1. **Browser / API Client -> FastAPI (`localhost`):** Untrusted HTTP inputs validated via Pydantic v2 `extra="forbid"`. CORS restricted to explicit localhost dev origins. Rate limiting (`slowapi`) protects execution/eval endpoints.
2. **LLM Provider Output -> Backend Parsers:** All responses from Ollama-compatible or external endpoints are treated as **untrusted data**. No `eval()`, `exec()`, dynamic SQL formatting, or shell execution is ever fed from model output.
3. **Instruction Vault -> Model Context:** Prompt injection or silent priority overrides are blocked by versioned immutability, explicit user approval state, and conflict flagging (`CONFLICTED`).
4. **Evidence Export -> Local Filesystem / Downloads:** Filenames and output paths are sanitized against path traversal (`Path.resolve()` boundary check), and payloads are scrubbed for secret patterns (`sk-`, `ghp_`, `Bearer `, `password=`, `api_key=`) prior to export.
5. **Data Purge / Destructive Actions:** Require explicit confirmation token (`confirm_phrase="DELETE_REAL_RECORDS"` or `"CONFIRM_DELETE"`) so accidental or automated calls cannot wipe evidence.

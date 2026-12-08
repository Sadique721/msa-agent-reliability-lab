# Known Limitations (`KNOWN_LIMITATIONS.md`)

1. **No Control Over External ChatGPT Memory:** This platform cannot modify OpenAI ChatGPT's proprietary memory, system prompts, weights, or hosted sessions. Reliability guarantees apply strictly inside MSA Agent Reliability Lab's own execution, vault, and evaluation pipelines.
2. **Repository `AGENTS.md` Is Guidance, Not Enforced Runtime Memory:** Unless an external coding tool actively loads and obeys `AGENTS.md`, rules in markdown alone cannot force model compliance.
3. **Local LLM Runtime Context:** On the development machine, native `ollama.exe` and port `11434` are absent; `OLLAMA_HOST=127.0.0.1:11435` exposes routed/shim endpoints (`size: 0`). True offline GGUF inference requires installing Ollama and pulling quantized models separately.
4. **Heuristic Boundaries in Deterministic Evaluators:** Deterministic feasibility, conflict, and claim detectors inspect explicit constraints, dependencies, keywords, polarity markers, and verification evidence—they do not perform full natural-language theorem proving without an optional model.
5. **Single-User Local SQLite Concurrency:** WAL mode supports concurrent dashboard reads alongside single-writer flows, but SQLite is not designed for high-write multi-node distributed traffic.

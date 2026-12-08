import { EvidenceCard, PageHeader, StatusBadge } from "../components/ObservatoryUi";
import type { DatasetMode, HealthStatus, ProviderStatusResponse } from "../types/api";

export function SettingsPage({
  mode,
  onChangeMode,
  theme,
  onToggleTheme,
  health,
  providerStatus,
  onProbeOllama,
  onSeedDemo,
  onResetDemo,
  busy,
}: {
  mode: DatasetMode;
  onChangeMode: (mode: DatasetMode) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  health: HealthStatus | null;
  providerStatus: ProviderStatusResponse | null;
  onProbeOllama: () => Promise<void>;
  onSeedDemo: () => Promise<void>;
  onResetDemo: () => Promise<void>;
  busy: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Settings"
        title="System Configuration & Adapter Controls"
        subtitle="Manage theme contrast, isolated Demo fixtures, and optional local/routed Ollama HTTP endpoint probes."
      />

      <div className="two-col-grid">
        <EvidenceCard
          title="Appearance & Observatory Theme"
          subtitle="High-contrast dark obsidian and light prism surfaces."
        >
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-prism" onClick={onToggleTheme}>
              Active Theme: {theme.toUpperCase()} (Toggle)
            </button>
            <StatusBadge label="WCAG 2.2 AA CONTRAST" tone="teal" />
          </div>
        </EvidenceCard>

        <EvidenceCard
          title="Workspace Mode & Dataset Isolation"
          subtitle="Demo fixtures and real evaluation results are stored separately and never mixed in dashboard aggregations."
        >
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className={`btn ${mode === "REAL" ? "btn-prism" : ""}`}
              onClick={() => onChangeMode("REAL")}
            >
              Active Mode: REAL
            </button>
            <button
              type="button"
              className={`btn ${mode === "DEMO" ? "btn-prism" : ""}`}
              onClick={() => onChangeMode("DEMO")}
            >
              Active Mode: DEMO
            </button>
            <button type="button" className="btn" disabled={busy} onClick={onSeedDemo}>
              Seed Demo Dataset
            </button>
            <button type="button" className="btn btn-coral" disabled={busy} onClick={onResetDemo}>
              Reset Demo Dataset
            </button>
          </div>
        </EvidenceCard>
      </div>

      <EvidenceCard
        title="Model Adapter & Local Environment"
        subtitle="Core reliability checks execute offline deterministically; Ollama HTTP probing is strictly opt-in."
        actions={
          <button type="button" className="btn btn-prism" disabled={busy} onClick={onProbeOllama}>
            Probe Configured Ollama Endpoint
          </button>
        }
      >
        <div className="mono" style={{ fontSize: "0.84rem", display: "grid", gap: "6px" }}>
          <div>Configured OLLAMA_BASE_URL: {health?.ollama_configured_url ?? "http://127.0.0.1:11435"}</div>
          <div>Default Model: {health?.ollama_default_model ?? "qwen2.5:7b-instruct"}</div>
          <div>Database Migrations Applied: {health?.applied_migrations_count ?? "Unknown"}</div>
        </div>

        {providerStatus?.ollama_provider?.probed !== false && providerStatus?.ollama_provider ? (
          <div
            style={{
              marginTop: "14px",
              padding: "12px",
              borderRadius: "10px",
              background: "var(--bg-input)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "8px", flexWrap: "wrap" }}>
              <StatusBadge
                label={providerStatus.ollama_provider.reachable ? "REACHABLE" : "UNREACHABLE"}
                tone={providerStatus.ollama_provider.reachable ? "teal" : "coral"}
              />
              <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                {providerStatus.ollama_provider.note ?? providerStatus.ollama_provider.error}
              </span>
            </div>
            {providerStatus.ollama_provider.models && providerStatus.ollama_provider.models.length > 0 ? (
              <ul className="mono" style={{ margin: 0, paddingLeft: "18px", fontSize: "0.8rem" }}>
                {providerStatus.ollama_provider.models.map((m) => (
                  <li key={m.name}>
                    {m.name} (size_bytes={m.size_bytes})
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </EvidenceCard>

      <EvidenceCard title="Product Scope & Limitations" subtitle="Explicit engineering honesty boundary">
        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          <li>This application cannot modify proprietary OpenAI ChatGPT internal memory, hidden prompts, or weights.</li>
          <li>Deterministic metrics are strictly separated from optional LLM-judged scores; unexecuted LLM scores remain null.</li>
          <li>Untrusted LLM outputs are never passed to shell execution or unrestricted filesystem paths.</li>
        </ul>
      </EvidenceCard>
    </div>
  );
}

import { Moon, Sun } from "lucide-react";
import { ModuleMasthead, StatusBadge, TrustTierBadge } from "../components/StudioUi";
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
  onChangeMode: (m: DatasetMode) => void;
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
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag="STUDIO CONFIGURATION & SANDBOXES"
        accentTone="teal"
        title="Environment,"
        emphasis="Palettes & Honesty."
        subtitle="Switch deliberately crafted visual themes, manage isolated DEMO vs REAL datasets, and inspect opt-in local Ollama HTTP probing."
      />

      {/* Interactive Theme Swatch Selector Gallery */}
      <section className="kss-slab">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontSize: "1.22rem" }}>Appearance &amp; Studio Identity</h2>
            <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
              Warm Ivory is our expressive default canvas; Dark Studio offers an independently tuned obsidian plum aesthetic.
            </p>
          </div>
          <TrustTierBadge tier="VERIFIED" />
        </div>

        <div className="kss-two-col">
          <button
            type="button"
            onClick={() => {
              if (theme !== "light") onToggleTheme();
            }}
            style={{
              textAlign: "left",
              padding: "16px",
              borderRadius: "16px",
              border: theme === "light" ? "2.5px solid var(--kss-tangerine)" : "1.5px solid var(--kss-border)",
              background: "#FFF7EC",
              color: "#211A24",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <strong style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <Sun size={16} /> Warm Ivory Studio (Default)
              </strong>
              <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>
                {theme === "light" ? "ACTIVE" : "SELECT"}
              </span>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              {["#FFF7EC", "#211A24", "#FF702E", "#FF496C", "#D9F65B", "#00B89C", "#FFC845"].map((hex) => (
                <span key={hex} style={{ width: "22px", height: "22px", borderRadius: "6px", background: hex, border: "1px solid #211A24" }} />
              ))}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (theme !== "dark") onToggleTheme();
            }}
            style={{
              textAlign: "left",
              padding: "16px",
              borderRadius: "16px",
              border: theme === "dark" ? "2.5px solid var(--kss-lime)" : "1.5px solid var(--kss-border)",
              background: "#1A131D",
              color: "#FFF7EC",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <strong style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <Moon size={16} /> Midnight Plum Studio (Dark)
              </strong>
              <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>
                {theme === "dark" ? "ACTIVE" : "SELECT"}
              </span>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              {["#1A131D", "#FFF7EC", "#FF7A3D", "#F059A7", "#DDF864", "#11CAA8", "#FFD057"].map((hex) => (
                <span key={hex} style={{ width: "22px", height: "22px", borderRadius: "6px", background: hex, border: "1px solid #FFF7EC" }} />
              ))}
            </div>
          </button>
        </div>
      </section>

      <div className="kss-two-col">
        <section className="kss-slab tint-marigold flat" style={{ background: "var(--kss-paper)" }}>
          <h2 style={{ fontSize: "1.18rem", marginBottom: "6px" }}>Workspace Mode &amp; Dataset Isolation</h2>
          <p style={{ margin: "0 0 12px", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
            DEMO fixtures and REAL evaluation records remain strictly separated inside SQLite.
          </p>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className={`kss-btn ${mode === "REAL" ? "kss-btn-teal" : ""}`} onClick={() => onChangeMode("REAL")}>
              Active Mode: REAL
            </button>
            <button type="button" className={`kss-btn ${mode === "DEMO" ? "kss-btn-marigold" : ""}`} onClick={() => onChangeMode("DEMO")}>
              Active Mode: DEMO
            </button>
            <button type="button" className="kss-btn" disabled={busy} onClick={() => void onSeedDemo()}>
              Seed Demo Dataset
            </button>
            <button type="button" className="kss-btn kss-btn-coral" disabled={busy} onClick={() => void onResetDemo()}>
              Reset Demo Dataset
            </button>
          </div>
        </section>

        <section className="kss-slab">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ fontSize: "1.18rem" }}>Model Adapter &amp; Local Environment</h2>
              <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
                Offline deterministic verification stays independent of optional Ollama HTTP probing.
              </p>
            </div>
            <button type="button" className="kss-btn kss-btn-tangerine" disabled={busy} onClick={() => void onProbeOllama()}>
              Probe Configured Ollama Endpoint
            </button>
          </div>

          <div className="mono" style={{ fontSize: "0.81rem", display: "grid", gap: "4px" }}>
            <div>Configured OLLAMA_BASE_URL: {health?.ollama_configured_url ?? "Loading..."}</div>
            <div>Default Model: {health?.ollama_default_model ?? "Loading..."}</div>
            <div>Database Migrations Applied: {health?.applied_migrations_count ?? 0}</div>
          </div>

          {providerStatus ? (
            <div className="kss-slab flat" style={{ marginTop: "12px", padding: "12px", background: "var(--kss-surface-muted)" }}>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                <StatusBadge
                  label={`Live Reachable: ${String(Boolean(providerStatus.ollama_provider.reachable))}`}
                  tone={providerStatus.ollama_provider.reachable ? "teal" : "coral"}
                />
                <StatusBadge
                  label={`Models Listed: ${providerStatus.ollama_provider.models?.length ?? 0}`}
                  tone="marigold"
                />
              </div>
              <div className="mono" style={{ fontSize: "0.78rem" }}>
                {providerStatus.ollama_provider.note ??
                  providerStatus.ollama_provider.error ??
                  providerStatus.offline_provider.note}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <section className="kss-slab flat">
        <h2 style={{ fontSize: "1.12rem", marginBottom: "6px" }}>Product Scope &amp; Engineering Honesty</h2>
        <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "0.88rem", color: "var(--kss-ink-soft)" }}>
          <li>Cannot modify proprietary OpenAI ChatGPT internal memory, hidden prompts, or hosted weights.</li>
          <li>Deterministic metrics remain strictly isolated from optional LLM-judged scores (`NOT RUN` stays explicit).</li>
          <li>Untrusted LLM outputs never execute arbitrary shell commands or unvalidated paths.</li>
        </ul>
      </section>
    </div>
  );
}

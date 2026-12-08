import { lazy, Suspense } from "react";
import { StatusBadge } from "./ObservatoryUi";
import type { DatasetMode, OverviewMetrics } from "../types/api";

const LazyPrismCanvas = lazy(async () => {
  const mod = await import("./PrismCoreCanvas");
  return { default: mod.PrismCoreCanvas };
});

export function PrismHeroObservatory({
  mode,
  overview,
  onPrimaryAction,
}: {
  mode: DatasetMode;
  overview: OverviewMetrics;
  onPrimaryAction: () => void;
}) {
  const totalTests = overview.passed_tests + overview.failed_tests;
  const passRatio = totalTests > 0 ? overview.passed_tests / totalTests : 0;
  const hasAlerts =
    overview.detected_loops > 0 ||
    overview.open_instruction_conflicts > 0 ||
    overview.unverified_completion_claims > 0;

  return (
    <section className="prism-hero-card" aria-label="Prism Observatory Summary">
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <StatusBadge label="PRISM OBSERVATORY" tone="violet" />
          <StatusBadge
            label={mode === "DEMO" ? "DEMO ONLY" : "REAL WORKSPACE"}
            tone={mode === "DEMO" ? "amber" : "teal"}
          />
          <StatusBadge
            label={overview.system_health.toUpperCase()}
            tone={overview.system_health === "healthy" ? "teal" : "coral"}
          />
        </div>

        <h2 style={{ fontSize: "clamp(1.45rem, 2.5vw, 2.1rem)", fontWeight: 800, lineHeight: 1.15 }}>
          Don&apos;t Trust AI Promises.{" "}
          <span
            style={{
              background: "var(--prism-gradient)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Measure AI Behaviour.
          </span>
        </h2>

        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.94rem", maxWidth: "60ch" }}>
          Evidence-driven reliability gates verify technical feasibility, catch no-progress loops, enforce versioned
          SQLite instructions, and isolate deterministic metrics from unexecuted LLM scores.
        </p>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-prism" onClick={onPrimaryAction}>
            {mode === "DEMO" && overview.total_evaluation_runs === 0
              ? "Populate Isolated Demo Dataset"
              : "Open Evaluation Studio"}
          </button>
          <div
            className="mono"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "6px 12px",
              borderRadius: "8px",
              background: "var(--bg-input)",
              border: "1px solid var(--border-subtle)",
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
            }}
          >
            <span>Vault: {overview.active_instructions} active</span>
            <span>|</span>
            <span>Supplied: {overview.supplied_to_model_instructions}</span>
            <span>|</span>
            <span>Conflicts: {overview.open_instruction_conflicts}</span>
          </div>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="prism-3d-stage" aria-label="Loading 3D Prism Core">
            <span className="badge badge-violet mono">INITIALIZING 3D PRISM...</span>
          </div>
        }
      >
        <LazyPrismCanvas verifiedRatio={passRatio} hasAlerts={hasAlerts} />
      </Suspense>
    </section>
  );
}

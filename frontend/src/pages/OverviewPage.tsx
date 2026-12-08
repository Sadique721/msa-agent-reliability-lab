import {
  EmptyState,
  EvidenceCard,
  EvaluationRadialChart,
  LoadingState,
  MetricCard,
  PageHeader,
  SpectrumBarGauge,
  StatusBadge,
  TrustTierBadge,
  toneForStatus,
} from "../components/ObservatoryUi";
import { PrismHeroObservatory } from "../components/PrismHeroObservatory";
import type { DatasetMode, HealthStatus, NavTab, OverviewMetrics } from "../types/api";

export function OverviewPage({
  mode,
  overview,
  health,
  onSeedDemo,
  onNavigate,
  busy,
}: {
  mode: DatasetMode;
  overview: OverviewMetrics | null;
  health: HealthStatus | null;
  onSeedDemo: () => void;
  onNavigate: (tab: NavTab) => void;
  busy: boolean;
}) {
  if (!overview) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <PageHeader
          section="Overview"
          title="Reliability Control Observatory"
          subtitle="Loading verified metrics from SQLite persistence..."
        />
        <LoadingState />
      </div>
    );
  }

  const totalTests = overview.passed_tests + overview.failed_tests;
  const adherenceLabel =
    overview.instruction_adherence_rate !== null
      ? `${Math.round(overview.instruction_adherence_rate * 100)}%`
      : "No Eval Run";

  const hasAnyData =
    overview.total_evaluation_runs > 0 ||
    overview.total_feasibility_assessments > 0 ||
    overview.total_execution_runs > 0 ||
    overview.total_instructions > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Overview"
        title="Reliability Control Observatory"
        subtitle="Real-time deterministic telemetry across Feasibility, Loops, Persistent Instructions, and Benchmarks."
        actions={<TrustTierBadge tier={mode === "DEMO" ? "DEMO_ONLY" : hasAnyData ? "VERIFIED" : "NOT_RUN"} />}
      />

      <PrismHeroObservatory
        mode={mode}
        overview={overview}
        onPrimaryAction={() =>
          mode === "DEMO" && overview.total_evaluation_runs === 0
            ? onSeedDemo()
            : onNavigate("evaluations")
        }
      />

      <div className="stat-grid">
        <MetricCard
          title="Evaluation Runs"
          value={overview.total_evaluation_runs}
          badge={mode}
          tone={mode === "DEMO" ? "amber" : "violet"}
          subtitle="Reproducible benchmark executions"
          accentGradient="linear-gradient(90deg, var(--accent-violet), var(--accent-cyan))"
        />
        <MetricCard
          title="Passed Tests"
          value={overview.passed_tests}
          badge={totalTests > 0 ? `${Math.round((overview.passed_tests / totalTests) * 100)}%` : "EMPTY"}
          tone={overview.passed_tests > 0 ? "teal" : "muted"}
          subtitle={`Failed tests: ${overview.failed_tests}`}
          accentGradient="linear-gradient(90deg, var(--accent-teal), var(--accent-cyan))"
        />
        <MetricCard
          title="Instruction Adherence"
          value={adherenceLabel}
          badge={overview.open_instruction_conflicts > 0 ? `${overview.open_instruction_conflicts} CONFLICTS` : "DETERMINISTIC"}
          tone={overview.open_instruction_conflicts > 0 ? "coral" : "violet"}
          subtitle={`${overview.active_instructions} active / ${overview.supplied_to_model_instructions} supplied`}
          accentGradient="linear-gradient(90deg, var(--accent-violet), var(--accent-coral))"
        />
        <MetricCard
          title="Detected Loops"
          value={overview.detected_loops}
          badge={`RECOVERY: ${overview.recovery_attempts}`}
          tone={overview.detected_loops > 0 ? "amber" : "teal"}
          subtitle={`Unverified completion claims: ${overview.unverified_completion_claims}`}
          accentGradient="linear-gradient(90deg, var(--accent-amber), var(--accent-coral))"
        />
        <MetricCard
          title="Recent Regressions"
          value={overview.recent_regressions}
          badge={overview.recent_regressions === 0 ? "STABLE" : "REGRESSED"}
          tone={overview.recent_regressions === 0 ? "teal" : "coral"}
          subtitle={`Active model: ${overview.active_model}`}
          accentGradient="linear-gradient(90deg, var(--accent-cyan), var(--accent-teal))"
        />
        <MetricCard
          title="System Health"
          value={(health?.status ?? overview.system_health).toUpperCase()}
          badge={`MIGRATIONS: ${health?.applied_migrations_count ?? "?"}`}
          tone="teal"
          subtitle={`Target: ${overview.configured_ollama_url}`}
          accentGradient="linear-gradient(90deg, var(--accent-teal), var(--accent-violet))"
        />
      </div>

      {!hasAnyData ? (
        <EvidenceCard
          title={mode === "DEMO" ? "Empty Demo Workspace" : "Empty Real Evaluation Workspace"}
          subtitle="All displayed metrics strictly reflect persisted SQLite records—zero synthetic placeholders are injected into REAL mode."
        >
          <EmptyState
            title="No reliability records recorded yet"
            description={
              mode === "DEMO"
                ? "Seed the isolated DEMO dataset to explore Scenarios A through E without installing an external LLM."
                : "Run your first Feasibility assessment, Loop trace check, Instruction rule, or 12-category Evaluation suite—or switch to DEMO mode to inspect sample runs."
            }
            action={
              <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
                {mode === "DEMO" ? (
                  <button type="button" className="btn btn-prism" disabled={busy} onClick={onSeedDemo}>
                    Seed Built-In Demo Dataset
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-prism" onClick={() => onNavigate("evaluations")}>
                      Run 12-Category Evaluation
                    </button>
                    <button type="button" className="btn" onClick={() => onNavigate("feasibility")}>
                      Open Feasibility Lab
                    </button>
                  </>
                )}
              </div>
            }
          />
        </EvidenceCard>
      ) : (
        <div className="two-col-grid">
          <EvidenceCard
            title="Test & Loop Telemetry Distribution"
            subtitle={`Calculated directly from ${mode} database rows`}
            actions={<StatusBadge label="LIVE SQLITE" tone="cyan" />}
          >
            <div style={{ marginBottom: "18px" }}>
              <EvaluationRadialChart
                passed={overview.passed_tests}
                failed={overview.failed_tests}
                label="Deterministic Benchmark Health"
              />
            </div>
            <SpectrumBarGauge
              label="Monitored Runs Halted by Loop Guard"
              value={overview.detected_loops}
              max={Math.max(1, overview.total_execution_runs)}
              color="var(--accent-amber)"
            />
            <SpectrumBarGauge
              label="Instructions Verified as Supplied to Model"
              value={overview.supplied_to_model_instructions}
              max={Math.max(1, overview.total_instructions)}
              color="var(--accent-cyan)"
            />
          </EvidenceCard>

          <EvidenceCard
            title="Feasibility Decisions Breakdown"
            subtitle={`Total assessments in ${mode}: ${overview.total_feasibility_assessments}`}
            actions={
              <button type="button" className="btn btn-ghost" onClick={() => onNavigate("feasibility")}>
                Assess Idea
              </button>
            }
          >
            {Object.keys(overview.feasibility_decisions).length === 0 ? (
              <EmptyState
                title="No feasibility runs yet"
                description="Use Feasibility Lab to test impossible, risky, underspecified, or valid requirements."
                action={
                  <button type="button" className="btn btn-prism" onClick={() => onNavigate("feasibility")}>
                    Test a Requirement
                  </button>
                }
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {Object.entries(overview.feasibility_decisions).map(([decision, count]) => (
                  <div
                    key={decision}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      background: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <StatusBadge label={decision} tone={toneForStatus(decision)} />
                    <span className="mono" style={{ fontWeight: 700, fontSize: "1rem" }}>
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </EvidenceCard>
        </div>
      )}
    </div>
  );
}

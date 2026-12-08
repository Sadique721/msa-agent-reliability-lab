import { BarGauge, EmptyState, SectionCard, StatCard, StatusBadge, toneForDecision } from "../components/StitchUi";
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
      <SectionCard title="Overview" subtitle="Loading live application telemetry...">
        <EmptyState title="Awaiting API response" description="Ensure the FastAPI backend is running." />
      </SectionCard>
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
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div className="stat-grid">
        <StatCard
          title="Evaluation Runs"
          value={overview.total_evaluation_runs}
          badge={mode}
          tone={mode === "DEMO" ? "warning" : "info"}
          subtitle="Reproducible benchmark executions"
        />
        <StatCard
          title="Passed Tests"
          value={overview.passed_tests}
          badge={totalTests > 0 ? `${Math.round((overview.passed_tests / totalTests) * 100)}%` : "EMPTY"}
          tone={overview.passed_tests > 0 ? "success" : "muted"}
          subtitle={`Failed tests: ${overview.failed_tests}`}
        />
        <StatCard
          title="Instruction Adherence"
          value={adherenceLabel}
          badge={overview.open_instruction_conflicts > 0 ? `${overview.open_instruction_conflicts} CONFLICTS` : "DETERMINISTIC"}
          tone={overview.open_instruction_conflicts > 0 ? "danger" : "info"}
          subtitle={`${overview.active_instructions} active / ${overview.supplied_to_model_instructions} supplied`}
        />
        <StatCard
          title="Detected Loops"
          value={overview.detected_loops}
          badge={`RECOVERY: ${overview.recovery_attempts}`}
          tone={overview.detected_loops > 0 ? "warning" : "success"}
          subtitle={`Unverified completion claims: ${overview.unverified_completion_claims}`}
        />
        <StatCard
          title="Recent Regressions"
          value={overview.recent_regressions}
          badge={overview.recent_regressions === 0 ? "STABLE" : "REGRESSED"}
          tone={overview.recent_regressions === 0 ? "success" : "danger"}
          subtitle={`Active model: ${overview.active_model}`}
        />
        <StatCard
          title="System Health"
          value={(health?.status ?? overview.system_health).toUpperCase()}
          badge={`MIGRATIONS: ${health?.applied_migrations_count ?? "?"}`}
          tone="success"
          subtitle={`Ollama target: ${overview.configured_ollama_url}`}
        />
      </div>

      {!hasAnyData ? (
        <SectionCard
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
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={onSeedDemo}>
                    Seed Built-In Demo Dataset
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" onClick={() => onNavigate("evaluations")}>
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
        </SectionCard>
      ) : (
        <div className="two-col-grid">
          <SectionCard
            title="Test & Loop Telemetry Distribution"
            subtitle={`Calculated directly from ${mode} database rows`}
          >
            <BarGauge
              label="Passed Benchmark Assertions"
              value={overview.passed_tests}
              max={Math.max(1, totalTests)}
              color="#10b981"
            />
            <BarGauge
              label="Failed Benchmark Assertions"
              value={overview.failed_tests}
              max={Math.max(1, totalTests)}
              color="#ef4444"
            />
            <BarGauge
              label="Monitored Runs Halted by Loop Guard"
              value={overview.detected_loops}
              max={Math.max(1, overview.total_execution_runs)}
              color="#f59e0b"
            />
            <BarGauge
              label="Instructions Verified as Supplied to Model"
              value={overview.supplied_to_model_instructions}
              max={Math.max(1, overview.total_instructions)}
              color="#38bdf8"
            />
          </SectionCard>

          <SectionCard
            title="Feasibility Decisions Breakdown"
            subtitle={`Total assessments in ${mode}: ${overview.total_feasibility_assessments}`}
          >
            {Object.keys(overview.feasibility_decisions).length === 0 ? (
              <EmptyState
                title="No feasibility runs yet"
                description="Use Feasibility Lab to test impossible, risky, underspecified, or valid requirements."
                action={
                  <button type="button" className="btn btn-primary" onClick={() => onNavigate("feasibility")}>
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
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: "rgba(11, 15, 25, 0.55)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <StatusBadge label={decision} tone={toneForDecision(decision)} />
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import {
  EmptyState,
  EvidenceCard,
  PageHeader,
  ResponsiveDataTable,
  StatusBadge,
  toneForStatus,
} from "../components/ObservatoryUi";
import type { EvaluationRun, ExecutionRun, FeasibilityAssessment } from "../types/api";

export function ExecutionHistoryPage({
  assessments,
  executionRuns,
  evaluationRuns,
}: {
  assessments: FeasibilityAssessment[];
  executionRuns: ExecutionRun[];
  evaluationRuns: EvaluationRun[];
}) {
  const [filterKind, setFilterKind] = useState<"ALL" | "TRACES" | "FEASIBILITY" | "EVALUATIONS">("ALL");
  const [query, setQuery] = useState("");
  const hasItems = assessments.length > 0 || executionRuns.length > 0 || evaluationRuns.length > 0;

  const q = query.trim().toLowerCase();

  const filteredExecs = executionRuns.filter(
    (r) => !q || r.run_name.toLowerCase().includes(q) || r.status.toLowerCase().includes(q)
  );
  const filteredFeas = assessments.filter(
    (a) => !q || a.task_title.toLowerCase().includes(q) || a.decision.toLowerCase().includes(q)
  );
  const filteredEvals = evaluationRuns.filter(
    (e) => !q || e.suite_name.toLowerCase().includes(q) || e.model_name.toLowerCase().includes(q)
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Execution History"
        title="Unified Reliability Run Ledger"
        subtitle="Searchable timeline across Feasibility Gates, Loop Detector traces, and Evaluation Suite runs."
      />

      <EvidenceCard
        title="Run Filter & Search"
        actions={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
            <input
              className="input"
              style={{ width: "220px", minHeight: "34px" }}
              placeholder="Search run name or status..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search execution history"
            />
            {(["ALL", "TRACES", "FEASIBILITY", "EVALUATIONS"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`btn ${filterKind === tab ? "btn-prism" : ""}`}
                style={{ minHeight: "34px", padding: "4px 12px" }}
                onClick={() => setFilterKind(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        }
      >
        {!hasItems ? (
          <EmptyState
            title="No recorded runs in this workspace mode"
            description="Run a Feasibility check, Loop simulation, or Evaluation suite to inspect historical runs."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {filterKind === "ALL" || filterKind === "TRACES" ? (
              <div>
                <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
                  Monitored Execution Traces ({filteredExecs.length})
                </h3>
                <ResponsiveDataTable
                  headers={["Run", "Status", "Steps", "Loop", "Completion", "Timestamp"]}
                  rows={filteredExecs.map((run) => [
                    run.run_name,
                    <StatusBadge key="st" label={run.status} tone={toneForStatus(run.status)} />,
                    <span key="sp" className="mono">{run.total_steps}</span>,
                    run.loop_detected ? "Halted" : "Clean",
                    run.completion_verified ? "Verified" : "Unverified",
                    <span key="ts" className="mono" style={{ fontSize: "0.75rem" }}>{run.created_at}</span>,
                  ])}
                />
              </div>
            ) : null}

            {filterKind === "ALL" || filterKind === "FEASIBILITY" ? (
              <div>
                <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
                  Feasibility Assessments ({filteredFeas.length})
                </h3>
                <ResponsiveDataTable
                  headers={["Task", "Decision", "Complexity", "Timestamp"]}
                  rows={filteredFeas.map((a) => [
                    a.task_title,
                    <StatusBadge key="dc" label={a.decision} tone={toneForStatus(a.decision)} />,
                    <span key="cx" className="mono">{a.estimated_complexity}</span>,
                    <span key="ts" className="mono" style={{ fontSize: "0.75rem" }}>{a.created_at}</span>,
                  ])}
                />
              </div>
            ) : null}

            {filterKind === "ALL" || filterKind === "EVALUATIONS" ? (
              <div>
                <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
                  Evaluation Suite Runs ({filteredEvals.length})
                </h3>
                <ResponsiveDataTable
                  headers={["Suite", "Model", "Passed / Total", "Regressions", "Timestamp"]}
                  rows={filteredEvals.map((e) => [
                    e.suite_name,
                    <span key="md" className="mono">{e.model_name}</span>,
                    <StatusBadge
                      key="pt"
                      label={`${e.passed_cases}/${e.total_cases}`}
                      tone={e.failed_cases === 0 ? "teal" : "amber"}
                    />,
                    <span key="rg" className="mono">{e.regression_count}</span>,
                    <span key="ts" className="mono" style={{ fontSize: "0.75rem" }}>{e.created_at}</span>,
                  ])}
                />
              </div>
            ) : null}
          </div>
        )}
      </EvidenceCard>
    </div>
  );
}

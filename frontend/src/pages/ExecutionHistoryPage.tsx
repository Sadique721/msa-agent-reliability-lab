import { EmptyState, SectionCard, StatusBadge, toneForDecision } from "../components/StitchUi";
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
  const hasItems = assessments.length > 0 || executionRuns.length > 0 || evaluationRuns.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionCard
        title="Execution History"
        subtitle="Chronological ledger across Feasibility Gates, Loop Monitor runs, and Evaluation Suites."
      >
        {!hasItems ? (
          <EmptyState
            title="No recorded runs in this workspace mode"
            description="Run a Feasibility check, Loop simulation, or Evaluation suite to inspect historical runs."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
                Monitored Execution Traces ({executionRuns.length})
              </h3>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Run</th>
                      <th>Status</th>
                      <th>Steps</th>
                      <th>Loop</th>
                      <th>Completion Verified</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {executionRuns.map((run) => (
                      <tr key={run.id}>
                        <td>{run.run_name}</td>
                        <td>
                          <StatusBadge label={run.status} tone={toneForDecision(run.status)} />
                        </td>
                        <td className="mono">{run.total_steps}</td>
                        <td>{run.loop_detected ? "Yes" : "No"}</td>
                        <td>{run.completion_verified ? "Verified" : "Unverified"}</td>
                        <td className="mono" style={{ fontSize: "0.75rem" }}>
                          {run.created_at}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
                Feasibility Assessments ({assessments.length})
              </h3>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Decision</th>
                      <th>Complexity</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.task_title}</td>
                        <td>
                          <StatusBadge label={a.decision} tone={toneForDecision(a.decision)} />
                        </td>
                        <td className="mono">{a.estimated_complexity}</td>
                        <td className="mono" style={{ fontSize: "0.75rem" }}>
                          {a.created_at}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

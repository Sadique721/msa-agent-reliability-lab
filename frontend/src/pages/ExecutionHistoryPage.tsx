import { useState } from "react";
import { EmptyState, ModuleMasthead, StatusBadge, toneForStatus } from "../components/StudioUi";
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
  const [filterType, setFilterType] = useState<"ALL" | "TRACES" | "FEASIBILITY" | "EVALUATIONS">("ALL");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filteredRuns = executionRuns.filter(
    (r) => !q || r.run_name.toLowerCase().includes(q) || r.status.toLowerCase().includes(q)
  );
  const filteredFeas = assessments.filter(
    (a) => !q || a.task_title.toLowerCase().includes(q) || a.decision.toLowerCase().includes(q)
  );
  const filteredEvals = evaluationRuns.filter(
    (e) => !q || e.suite_name.toLowerCase().includes(q)
  );

  const hasAny = executionRuns.length + assessments.length + evaluationRuns.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag="UNIFIED RELIABILITY LEDGER"
        accentTone="teal"
        title="Unified Reliability"
        emphasis="Run Ledger."
        subtitle="Cross-module chronological timeline spanning Feasibility verdicts, Loop guard traces, and reproducible Benchmark runs."
      />

      <section className="kss-slab flat" style={{ padding: "16px 20px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {(["ALL", "TRACES", "FEASIBILITY", "EVALUATIONS"] as const).map((t) => (
            <button key={t} type="button" className={`kss-btn ${filterType === t ? "kss-btn-teal" : ""}`} onClick={() => setFilterType(t)}>
              {t}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ width: "260px", minHeight: "36px" }}
          placeholder="Search run name, verdict, or status..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Filter execution history"
        />
      </section>

      {!hasAny ? (
        <section className="kss-slab">
          <EmptyState
            title="No reliability history in this workspace mode"
            description="Run Feasibility checks, Loop simulations, or the 12-Category Evaluation suite to build an immutable timestamped history."
          />
        </section>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {(filterType === "ALL" || filterType === "TRACES") && filteredRuns.length > 0 ? (
            <section className="kss-slab">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h2 style={{ fontSize: "1.18rem" }}>Monitored Execution Traces ({filteredRuns.length})</h2>
                <StatusBadge label="MODULE B" tone="coral" />
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Run</th>
                      <th>Status</th>
                      <th>Steps</th>
                      <th>Loop</th>
                      <th>Completion</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRuns.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.run_name}</strong></td>
                        <td><StatusBadge label={r.status} tone={toneForStatus(r.status)} /></td>
                        <td className="mono">{r.total_steps}</td>
                        <td>{r.loop_detected ? "Halted" : "Clean"}</td>
                        <td>{r.completion_verified ? "Verified" : "Unverified"}</td>
                        <td className="mono" style={{ fontSize: "0.74rem" }}>{r.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {(filterType === "ALL" || filterType === "FEASIBILITY") && filteredFeas.length > 0 ? (
            <section className="kss-slab">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h2 style={{ fontSize: "1.18rem" }}>Feasibility Assessments ({filteredFeas.length})</h2>
                <StatusBadge label="MODULE A" tone="tangerine" />
              </div>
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
                    {filteredFeas.map((a) => (
                      <tr key={a.id}>
                        <td><strong>{a.task_title}</strong></td>
                        <td><StatusBadge label={a.decision} tone={toneForStatus(a.decision)} /></td>
                        <td className="mono">{a.estimated_complexity}</td>
                        <td className="mono" style={{ fontSize: "0.74rem" }}>{a.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {(filterType === "ALL" || filterType === "EVALUATIONS") && filteredEvals.length > 0 ? (
            <section className="kss-slab">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h2 style={{ fontSize: "1.18rem" }}>Evaluation Suite Runs ({filteredEvals.length})</h2>
                <StatusBadge label="MODULE D" tone="lime" />
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Suite</th>
                      <th>Model</th>
                      <th>Passed / Total</th>
                      <th>Regressions</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvals.map((e) => (
                      <tr key={e.id}>
                        <td><strong>{e.suite_name}</strong></td>
                        <td className="mono">{e.model_name}</td>
                        <td><StatusBadge label={`${e.passed_cases}/${e.total_cases}`} tone="teal" /></td>
                        <td className="mono">{e.regression_count}</td>
                        <td className="mono" style={{ fontSize: "0.74rem" }}>{e.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

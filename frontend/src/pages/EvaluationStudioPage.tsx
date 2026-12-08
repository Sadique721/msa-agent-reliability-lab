import { useState } from "react";
import { BarGauge, EmptyState, SectionCard, StatusBadge } from "../components/StitchUi";
import type { DatasetMode, EvaluationRun, EvaluationScenario } from "../types/api";

export function EvaluationStudioPage({
  mode,
  scenarios,
  evalRuns,
  onRunSuite,
  busy,
}: {
  mode: DatasetMode;
  scenarios: EvaluationScenario[];
  evalRuns: EvaluationRun[];
  onRunSuite: (payload: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}) {
  const [suiteName, setSuiteName] = useState("core-12-reliability-suite");
  const [repeatCount, setRepeatCount] = useState(1);
  const [baselineId, setBaselineId] = useState("");
  const [useLlmJudge, setUseLlmJudge] = useState(false);
  const [judgeModel, setJudgeModel] = useState("qwen2.5:7b-instruct");

  const latest = evalRuns[0] ?? null;

  async function handleRun() {
    await onRunSuite({
      suite_name: suiteName,
      model_name: useLlmJudge ? `deterministic+${judgeModel}` : "deterministic-engine",
      provider_mode: useLlmJudge ? "HYBRID" : "DETERMINISTIC",
      repeat_count: repeatCount,
      baseline_run_id: baselineId || null,
      use_optional_llm_judge: useLlmJudge,
      judge_model: useLlmJudge ? judgeModel : null,
      dataset_mode: mode,
    });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionCard
        title="Module D — Reliability Evaluation Studio"
        subtitle="Runs 12 reproducible reliability categories and separates deterministic metrics strictly from optional LLM-judged scores."
      >
        <div className="stat-grid" style={{ marginBottom: "14px" }}>
          <div>
            <label className="field-label" htmlFor="eval-suite">
              Suite Name
            </label>
            <input
              id="eval-suite"
              className="input"
              value={suiteName}
              onChange={(e) => setSuiteName(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="eval-repeat">
              Repeat Count (1-5)
            </label>
            <input
              id="eval-repeat"
              type="number"
              min={1}
              max={5}
              className="input"
              value={repeatCount}
              onChange={(e) => setRepeatCount(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="eval-baseline">
              Baseline Run Comparison (Optional)
            </label>
            <select
              id="eval-baseline"
              className="select"
              value={baselineId}
              onChange={(e) => setBaselineId(e.target.value)}
            >
              <option value="">None (First Baseline)</option>
              {evalRuns.map((run) => (
                <option key={run.id} value={run.id}>
                  {run.suite_name} ({run.passed_cases}/{run.total_cases})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center", marginBottom: "12px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem" }}>
            <input
              type="checkbox"
              checked={useLlmJudge}
              onChange={(e) => setUseLlmJudge(e.target.checked)}
            />
            Invoke Optional Ollama HTTP Judge (Untrusted Secondary Signal)
          </label>
          {useLlmJudge ? (
            <input
              className="input"
              style={{ maxWidth: "240px" }}
              value={judgeModel}
              onChange={(e) => setJudgeModel(e.target.value)}
              aria-label="Judge Model Name"
            />
          ) : null}
        </div>

        <button type="button" className="btn btn-primary" disabled={busy} onClick={handleRun}>
          {busy ? "Running 12 Scenarios..." : `Run Reproducible Suite (${mode})`}
        </button>
      </SectionCard>

      {latest ? (
        <div className="two-col-grid">
          <SectionCard
            title={`Deterministic Metrics (${latest.passed_cases}/${latest.total_cases} Passed)`}
            subtitle={`Suite: ${latest.suite_name} | Regressions vs Baseline: ${latest.regression_count}`}
            actions={<StatusBadge label="DETERMINISTIC" tone="info" />}
          >
            {Object.entries(latest.deterministic_metrics).map(([metric, val]) => {
              if (val === null) return null;
              const isRatio = metric.includes("rate") || metric.includes("accuracy");
              return (
                <BarGauge
                  key={metric}
                  label={metric}
                  value={isRatio ? Math.round(val * 100) : val}
                  max={isRatio ? 100 : Math.max(1, latest.total_cases)}
                  color={metric.includes("false") || metric.includes("unsupported") || metric.includes("regression") ? "#f59e0b" : "#10b981"}
                  rightText={isRatio ? `${Math.round(val * 100)}%` : String(val)}
                />
              );
            })}
          </SectionCard>

          <SectionCard
            title="LLM-Judged Metrics (Isolated)"
            subtitle="Retains judge prompt, model, raw output, and limitations separately."
            actions={
              <StatusBadge
                label={latest.llm_judged_metrics.executed ? "EXECUTED" : "NOT_RUN"}
                tone={latest.llm_judged_metrics.executed ? "warning" : "muted"}
              />
            }
          >
            <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", marginTop: 0 }}>
              {latest.llm_judged_metrics.limitations}
            </p>
            <div className="mono" style={{ fontSize: "0.85rem" }}>
              <div>Judge Model: {latest.llm_judged_metrics.judge_model ?? "None"}</div>
              <div>Scored Cases: {latest.llm_judged_metrics.scored_cases}</div>
              <div>
                Average Judge Score:{" "}
                {latest.llm_judged_metrics.average_judge_score !== null
                  ? latest.llm_judged_metrics.average_judge_score
                  : "N/A (Not Invented)"}
              </div>
            </div>
          </SectionCard>
        </div>
      ) : (
        <SectionCard title="Latest Evaluation Results">
          <EmptyState
            title="No evaluation suite executed in this mode"
            description="Run the 12-category deterministic suite above to capture reproducible baseline metrics."
          />
        </SectionCard>
      )}

      {latest ? (
        <SectionCard title={`Scenario Evidence Table (${latest.results.length} results)`}>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test ID</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th>Outcome</th>
                  <th>Actual Output & Evidence</th>
                </tr>
              </thead>
              <tbody>
                {latest.results.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.test_id}</td>
                    <td>{r.category}</td>
                    <td>
                      <StatusBadge label={r.evaluation_method} tone="info" />
                    </td>
                    <td>
                      <StatusBadge label={r.passed ? "PASS" : "FAIL"} tone={r.passed ? "success" : "danger"} />
                    </td>
                    <td>
                      <div style={{ fontSize: "0.82rem" }}>{r.actual_output}</div>
                      {r.failure_reason ? (
                        <div style={{ fontSize: "0.78rem", color: "#fca5a5" }}>{r.failure_reason}</div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title={`Scenario Catalog (${scenarios.length} built-in cases)`}>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Expected Behaviour</th>
                <th>Forbidden Behaviour</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.test_id}>
                  <td className="mono">{s.test_id}</td>
                  <td>{s.category}</td>
                  <td style={{ fontSize: "0.82rem" }}>{s.expected_behavior}</td>
                  <td style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>{s.forbidden_behavior}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

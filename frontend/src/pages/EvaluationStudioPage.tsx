import { useState } from "react";
import {
  EmptyState,
  EvaluationRadialChart,
  EvidenceCard,
  PageHeader,
  SpectrumBarGauge,
  StatusBadge,
  TrustTierBadge,
} from "../components/ObservatoryUi";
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
  const [filterOutcome, setFilterOutcome] = useState<"ALL" | "PASS" | "FAIL">("ALL");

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

  const visibleResults =
    latest?.results.filter((r) =>
      filterOutcome === "ALL" ? true : filterOutcome === "PASS" ? r.passed : !r.passed
    ) ?? [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Evaluation Studio"
        title="Module D — Reliability Evaluation Studio"
        subtitle="Executes 12 reproducible reliability categories while isolating deterministic verification from optional LLM-judged scoring."
      />

      <EvidenceCard
        title="Benchmark Suite Configurator"
        subtitle="Compare repeated runs against a saved baseline to surface regressions deterministically."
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

        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center", marginBottom: "14px" }}>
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

        <button type="button" className="btn btn-prism" disabled={busy} onClick={handleRun}>
          {busy ? "Running 12 Scenarios..." : `Run Reproducible Suite (${mode})`}
        </button>
      </EvidenceCard>

      {latest ? (
        <div className="two-col-grid">
          <EvidenceCard
            title={`Deterministic Metrics (${latest.passed_cases}/${latest.total_cases} Passed)`}
            subtitle={`Suite: ${latest.suite_name} | Regressions vs Baseline: ${latest.regression_count}`}
            actions={<StatusBadge label="DETERMINISTIC" tone="cyan" />}
          >
            <div style={{ marginBottom: "18px" }}>
              <EvaluationRadialChart
                passed={latest.passed_cases}
                failed={latest.failed_cases}
                label="Deterministic Suite Score"
              />
            </div>

            {Object.entries(latest.deterministic_metrics).map(([metric, val]) => {
              if (val === null) return null;
              const isRatio = metric.includes("rate") || metric.includes("accuracy");
              const isRiskMetric =
                metric.includes("false") || metric.includes("unsupported") || metric.includes("regression");
              return (
                <SpectrumBarGauge
                  key={metric}
                  label={metric}
                  value={isRatio ? Math.round(val * 100) : val}
                  max={isRatio ? 100 : Math.max(1, latest.total_cases)}
                  color={isRiskMetric ? "var(--accent-amber)" : "var(--accent-teal)"}
                  rightText={isRatio ? `${Math.round(val * 100)}%` : String(val)}
                />
              );
            })}
          </EvidenceCard>

          <EvidenceCard
            title="LLM-Judged Metrics (Isolated)"
            subtitle="Retains judge prompt, model, raw output, and limitations without ever inventing unexecuted scores."
            actions={
              latest.llm_judged_metrics.executed ? (
                <StatusBadge label="EXECUTED" tone="amber" />
              ) : (
                <TrustTierBadge tier="NOT_RUN" />
              )
            }
          >
            <div
              style={{
                padding: "14px",
                borderRadius: "10px",
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
                marginBottom: "14px",
              }}
            >
              <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", margin: "0 0 10px" }}>
                {latest.llm_judged_metrics.limitations}
              </p>
              <div className="mono" style={{ fontSize: "0.84rem", display: "grid", gap: "6px" }}>
                <div>Judge Model: {latest.llm_judged_metrics.judge_model ?? "None"}</div>
                <div>Scored Cases: {latest.llm_judged_metrics.scored_cases}</div>
                <div>
                  Average Judge Score:{" "}
                  {latest.llm_judged_metrics.average_judge_score !== null
                    ? latest.llm_judged_metrics.average_judge_score
                    : "N/A (Not Invented)"}
                </div>
              </div>
            </div>

            {!latest.llm_judged_metrics.executed ? (
              <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                Status is explicitly <code className="mono">NOT_RUN</code>. Enable the optional Ollama HTTP Judge above
                only when a live model endpoint is intentionally targeted.
              </div>
            ) : null}
          </EvidenceCard>
        </div>
      ) : (
        <EvidenceCard title="Latest Evaluation Results">
          <EmptyState
            title="No evaluation suite executed in this mode"
            description="Run the 12-category deterministic suite above to capture reproducible baseline metrics."
          />
        </EvidenceCard>
      )}

      {latest ? (
        <EvidenceCard
          title={`Scenario Evidence Table (${visibleResults.length}/${latest.results.length} results)`}
          actions={
            <div style={{ display: "flex", gap: "6px" }}>
              {(["ALL", "PASS", "FAIL"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`btn ${filterOutcome === opt ? "btn-prism" : ""}`}
                  style={{ minHeight: "32px", padding: "4px 12px" }}
                  onClick={() => setFilterOutcome(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          }
        >
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test ID</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th>Outcome</th>
                  <th>Actual Output &amp; Evidence</th>
                </tr>
              </thead>
              <tbody>
                {visibleResults.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.test_id}</td>
                    <td>{r.category}</td>
                    <td>
                      <StatusBadge label={r.evaluation_method} tone="cyan" />
                    </td>
                    <td>
                      <StatusBadge label={r.passed ? "PASS" : "FAIL"} tone={r.passed ? "teal" : "coral"} />
                    </td>
                    <td>
                      <div style={{ fontSize: "0.83rem" }}>{r.actual_output}</div>
                      {r.judge_raw_output ? (
                        <div className="mono" style={{ fontSize: "0.75rem", color: "var(--accent-violet)", marginTop: "4px" }}>
                          Judge raw: {r.judge_raw_output}
                        </div>
                      ) : null}
                      {r.failure_reason ? (
                        <div style={{ fontSize: "0.78rem", color: "var(--accent-coral)" }}>{r.failure_reason}</div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EvidenceCard>
      ) : null}

      <EvidenceCard title={`Scenario Catalog (${scenarios.length} built-in cases)`}>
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
      </EvidenceCard>
    </div>
  );
}

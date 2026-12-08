import { useState, type FormEvent } from "react";
import {
  BenchmarkRingChart,
  EmptyState,
  ModuleMasthead,
  SignalBarGauge,
  StatusBadge,
  TrustTierBadge,
} from "../components/StudioUi";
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
  const [llmEnabled, setLlmEnabled] = useState(false);
  const [outcomeFilter, setOutcomeFilter] = useState<"ALL" | "PASS" | "FAIL">("ALL");

  const latest = evalRuns[0] ?? null;

  async function handleRun(e: FormEvent) {
    e.preventDefault();
    await onRunSuite({
      suite_name: suiteName,
      repeat_count: repeatCount,
      baseline_run_id: baselineId || null,
      llm_judged_enabled: llmEnabled,
      dataset_mode: mode,
    });
  }

  const results = (latest?.results ?? []).filter((r) => {
    if (outcomeFilter === "PASS") return r.passed;
    if (outcomeFilter === "FAIL") return !r.passed;
    return true;
  });

  const detCount = latest?.results.length ?? 0;
  const detPassedCount = latest?.results.filter((r) => r.passed).length ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag="MODULE D // 12-CATEGORY BENCHMARK CONSOLE"
        accentTone="lime"
        title="Reproducible Engineering"
        emphasis="Score Matrix."
        subtitle="Deterministic verification vs optional LLM-judged evaluation kept strictly isolated so unexecuted model scores are never forged."
      />

      {/* Runner Control Strip */}
      <section className="kss-slab">
        <form onSubmit={handleRun} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
            <div>
              <label className="field-label" htmlFor="eval-suite">Suite Name</label>
              <input id="eval-suite" className="input mono" value={suiteName} onChange={(e) => setSuiteName(e.target.value)} required />
            </div>
            <div>
              <label className="field-label" htmlFor="eval-repeats">Repeat Count (1-5)</label>
              <input id="eval-repeats" type="number" min={1} max={5} className="input mono" value={repeatCount} onChange={(e) => setRepeatCount(Number(e.target.value))} />
            </div>
            <div>
              <label className="field-label" htmlFor="eval-base">Baseline Run Comparison</label>
              <select id="eval-base" className="select" value={baselineId} onChange={(e) => setBaselineId(e.target.value)}>
                <option value="">None (First Baseline)</option>
                {evalRuns.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.suite_name} ({r.passed_cases}/{r.total_cases}) — {r.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem", fontWeight: 600 }}>
              <input type="checkbox" checked={llmEnabled} onChange={(e) => setLlmEnabled(e.target.checked)} />
              Invoke Optional Ollama HTTP Judge (Untrusted Secondary Signal)
            </label>
            <button type="submit" className="kss-btn kss-btn-lime" disabled={busy}>
              {busy ? "Executing Suite..." : `Run Reproducible Suite (${mode})`}
            </button>
          </div>
        </form>
      </section>

      {/* Split Engine Verification vs Isolated NOT_RUN LLM Panel */}
      {latest ? (
        <>
          <div className="kss-asymmetric-60-40">
            <section className="kss-slab">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ fontSize: "1.24rem" }}>Deterministic Metrics ({detPassedCount}/{detCount} Passed)</h2>
                  <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
                    Suite: {latest.suite_name} | Regressions vs Baseline: {latest.regression_count}
                  </p>
                </div>
                <TrustTierBadge tier="DETERMINISTIC" />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <BenchmarkRingChart
                  passed={detPassedCount}
                  failed={Math.max(0, detCount - detPassedCount)}
                  label="Deterministic Suite Score"
                />
              </div>

              {/* 12-Category Outcome Matrix Heatmap */}
              <div style={{ marginBottom: "16px" }}>
                <div className="mono" style={{ fontSize: "0.75rem", fontWeight: 800, marginBottom: "8px" }}>
                  12-SCENARIO OUTCOME MATRIX
                </div>
                <div className="eval-matrix-grid">
                  {latest.results.map((r) => (
                    <div
                      key={`tile-${r.test_id}`}
                      className="eval-matrix-cell"
                      style={{
                        background: r.passed ? "var(--tint-lime)" : "var(--tint-coral)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "4px" }}>
                        <span className="mono" style={{ fontWeight: 800, fontSize: "0.76rem" }}>{r.test_id}</span>
                        <StatusBadge label={r.passed ? "PASS" : "FAIL"} tone={r.passed ? "teal" : "coral"} />
                      </div>
                      <div style={{ fontSize: "0.73rem", color: "var(--kss-ink-soft)", marginTop: "4px", textTransform: "capitalize" }}>
                        {r.category.replace(/_/g, " ")}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {Object.entries(latest.deterministic_metrics).map(([metric, val]) => {
                const numericVal = typeof val === "number" ? val : 0;
                const isRatio = typeof val === "number" && val <= 1 && (metric.includes("rate") || metric.includes("accuracy"));
                const displayVal = isRatio ? Math.round(numericVal * 100) : numericVal;
                return (
                  <SignalBarGauge
                    key={metric}
                    label={metric.replace(/_/g, " ")}
                    value={displayVal}
                    max={isRatio ? 100 : Math.max(12, displayVal)}
                    rightText={val === null ? "N/A" : isRatio ? `${displayVal}%` : String(val)}
                    color={
                      metric.includes("false") || metric.includes("unsupported") || metric.includes("regression")
                        ? displayVal > 0
                          ? "var(--kss-coral)"
                          : "var(--kss-teal)"
                        : "var(--kss-teal)"
                    }
                  />
                );
              })}
            </section>

            <section className="kss-slab tint-pink flat" style={{ background: "var(--kss-paper)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <div>
                  <h2 style={{ fontSize: "1.2rem" }}>LLM-Judged Metrics (Isolated)</h2>
                  <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
                    Unexecuted scores remain explicitly NOT RUN—never invented.
                  </p>
                </div>
                <TrustTierBadge tier={latest.llm_judged_metrics.executed ? "VERIFIED" : "NOT RUN"} />
              </div>

              <div className="kss-slab tint-pink flat mono" style={{ padding: "14px", fontSize: "0.82rem" }}>
                <div>Status: {latest.llm_judged_metrics.executed ? "EXECUTED" : "NOT_RUN"}</div>
                <div style={{ marginTop: "4px" }}>Judge Model: {latest.llm_judged_metrics.judge_model ?? "None"}</div>
                <div style={{ marginTop: "4px" }}>Scored Cases: {latest.llm_judged_metrics.scored_cases}</div>
                <div style={{ marginTop: "4px" }}>
                  Average Judge Score:{" "}
                  {latest.llm_judged_metrics.average_judge_score !== null
                    ? String(latest.llm_judged_metrics.average_judge_score)
                    : "N/A (Not Invented)"}
                </div>
              </div>

              <div style={{ marginTop: "12px", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
                {latest.llm_judged_metrics.limitations || latest.judge_limitations}
              </div>
            </section>
          </div>

          <section className="kss-slab">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
              <h2 style={{ fontSize: "1.2rem" }}>Scenario Evidence Table ({results.length}/{detCount} results)</h2>
              <div style={{ display: "flex", gap: "6px" }}>
                {(["ALL", "PASS", "FAIL"] as const).map((f) => (
                  <button key={f} type="button" className={`kss-btn ${outcomeFilter === f ? "kss-btn-lime" : ""}`} onClick={() => setOutcomeFilter(f)}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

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
                  {results.map((r) => (
                    <tr key={r.test_id}>
                      <td className="mono">{r.test_id}</td>
                      <td>{r.category}</td>
                      <td><StatusBadge label={r.evaluation_method} tone="marigold" /></td>
                      <td><StatusBadge label={r.passed ? "PASS" : "FAIL"} tone={r.passed ? "teal" : "coral"} /></td>
                      <td className="mono" style={{ fontSize: "0.78rem" }}>{r.evidence.join(" | ") || r.actual_output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="kss-slab">
          <EmptyState
            title="No benchmark run executed in this mode yet"
            description="Run the 12-category deterministic suite above to populate pass/fail matrices, baseline diffs, and scenario evidence."
          />
        </section>
      )}

      <section className="kss-slab">
        <div style={{ marginBottom: "12px" }}>
          <h2 style={{ fontSize: "1.2rem" }}>Scenario Catalog ({scenarios.length} built-in cases)</h2>
          <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
            Immutable benchmark scenarios enforcing every reliability rule.
          </p>
        </div>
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
                  <td>{s.expected_behavior}</td>
                  <td style={{ color: "var(--kss-ink-soft)" }}>{s.forbidden_behavior}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

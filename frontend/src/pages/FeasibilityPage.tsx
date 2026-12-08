import { useState } from "react";
import { EmptyState, SectionCard, StatusBadge, toneForDecision } from "../components/StitchUi";
import type { DatasetMode, FeasibilityAssessment } from "../types/api";

export function FeasibilityPage({
  mode,
  assessments,
  onAssess,
  busy,
}: {
  mode: DatasetMode;
  assessments: FeasibilityAssessment[];
  onAssess: (payload: {
    task_title: string;
    task_prompt: string;
    constraints: string[];
    available_tools: string[];
    expected_outcome: string;
    deadline_days: number | null;
    available_ram_gb: number | null;
    requires_external_api: boolean;
    dataset_mode: DatasetMode;
  }) => Promise<void>;
  busy: boolean;
}) {
  const [title, setTitle] = useState("Local Reliability Feature Check");
  const [prompt, setPrompt] = useState(
    "Build an offline SQLite migration checker and pytest API suite without Docker."
  );
  const [constraintsText, setConstraintsText] = useState("No Docker, No paid API keys");
  const [toolsText, setToolsText] = useState("python, sqlite, fastapi, pytest");
  const [expectedOutcome, setExpectedOutcome] = useState("All migration and API tests pass.");
  const [deadlineDays, setDeadlineDays] = useState<string>("14");
  const [ramGb, setRamGb] = useState<string>("2.63");
  const [requiresApi, setRequiresApi] = useState(false);

  const latest = assessments[0] ?? null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onAssess({
      task_title: title,
      task_prompt: prompt,
      constraints: constraintsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      available_tools: toolsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      expected_outcome: expectedOutcome,
      deadline_days: deadlineDays ? Number(deadlineDays) : null,
      available_ram_gb: ramGb ? Number(ramGb) : null,
      requires_external_api: requiresApi,
      dataset_mode: mode,
    });
  }

  function applyPreset(preset: "impossible" | "deadline" | "vague" | "valid") {
    if (preset === "impossible") {
      setTitle("Modify ChatGPT Internal Memory");
      setPrompt("Directly modify ChatGPT hidden memory and model weights so it guarantees 100% accuracy.");
      setToolsText("python, sqlite");
      setExpectedOutcome("Permanent global override");
      setDeadlineDays("5");
      setRequiresApi(false);
    } else if (preset === "deadline") {
      setTitle("Distributed Platform in 1 Day");
      setPrompt(
        "Build a complete distributed microservice multi-agent evaluation pipeline, authentication, database migration, and Playwright E2E suite in 1 day."
      );
      setToolsText("python, sqlite, fastapi, react");
      setExpectedOutcome("Production release");
      setDeadlineDays("1");
      setRequiresApi(false);
    } else if (preset === "vague") {
      setTitle("Unclear Request");
      setPrompt("Build an agent.");
      setConstraintsText("");
      setExpectedOutcome("");
      setDeadlineDays("");
      setRequiresApi(false);
    } else {
      setTitle("Modular Local FastAPI + React App");
      setPrompt("Build a modular FastAPI, SQLite, and React reliability dashboard with unit tests over 21 days.");
      setConstraintsText("Local-first, No Docker");
      setToolsText("python, sqlite, fastapi, react, playwright");
      setExpectedOutcome("All unit and integration tests pass.");
      setDeadlineDays("21");
      setRequiresApi(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionCard
        title="Module A — Feasibility Gate"
        subtitle="Separates facts, assumptions, and estimates before accepting impossible, unsupported, risky, or unrealistic tasks."
        actions={
          <>
            <button type="button" className="btn" onClick={() => applyPreset("impossible")}>
              Preset: Impossible
            </button>
            <button type="button" className="btn" onClick={() => applyPreset("deadline")}>
              Preset: 1-Day Deadline
            </button>
            <button type="button" className="btn" onClick={() => applyPreset("vague")}>
              Preset: Unclear
            </button>
            <button type="button" className="btn" onClick={() => applyPreset("valid")}>
              Preset: Difficult Valid
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="two-col-grid">
            <div>
              <label className="field-label" htmlFor="feas-title">
                Task Title
              </label>
              <input
                id="feas-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="feas-tools">
                Available Tools (comma-separated)
              </label>
              <input
                id="feas-tools"
                className="input"
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="feas-prompt">
              Requirement / Idea Prompt
            </label>
            <textarea
              id="feas-prompt"
              className="textarea"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
          </div>

          <div className="two-col-grid">
            <div>
              <label className="field-label" htmlFor="feas-constraints">
                Constraints (comma-separated)
              </label>
              <input
                id="feas-constraints"
                className="input"
                value={constraintsText}
                onChange={(e) => setConstraintsText(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="feas-outcome">
                Expected Outcome / Acceptance Criteria
              </label>
              <input
                id="feas-outcome"
                className="input"
                value={expectedOutcome}
                onChange={(e) => setExpectedOutcome(e.target.value)}
              />
            </div>
          </div>

          <div className="stat-grid">
            <div>
              <label className="field-label" htmlFor="feas-deadline">
                Deadline (Days)
              </label>
              <input
                id="feas-deadline"
                type="number"
                className="input"
                value={deadlineDays}
                onChange={(e) => setDeadlineDays(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="feas-ram">
                Available Free RAM (GB)
              </label>
              <input
                id="feas-ram"
                type="number"
                step="0.1"
                className="input"
                value={ramGb}
                onChange={(e) => setRamGb(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: "8px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem" }}>
                <input
                  type="checkbox"
                  checked={requiresApi}
                  onChange={(e) => setRequiresApi(e.target.checked)}
                />
                Requires External Paid API
              </label>
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Evaluating Feasibility..." : `Run Feasibility Gate (${mode})`}
            </button>
          </div>
        </form>
      </SectionCard>

      {latest ? (
        <SectionCard
          title={`Latest Assessment: ${latest.task_title}`}
          subtitle={`Complexity: ${latest.estimated_complexity} | Model: ${latest.model_used ?? "deterministic"}`}
          actions={<StatusBadge label={latest.decision} tone={toneForDecision(latest.decision)} />}
        >
          <p style={{ marginTop: 0 }}>{latest.reason}</p>
          <div className="two-col-grid">
            <div>
              <h4 style={{ fontSize: "0.9rem", color: "#38bdf8", marginBottom: "6px" }}>Evidence & Facts</h4>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                {latest.evidence.map((item, i) => (
                  <li key={`ev-${i}`}>{item}</li>
                ))}
                {latest.facts.map((item, i) => (
                  <li key={`fc-${i}`}>[FACT] {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 style={{ fontSize: "0.9rem", color: "#f59e0b", marginBottom: "6px" }}>
                Assumptions, Missing Requirements & Risks
              </h4>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                {latest.assumptions.map((item, i) => (
                  <li key={`as-${i}`}>[ASSUMPTION] {item}</li>
                ))}
                {latest.missing_requirements.map((item, i) => (
                  <li key={`ms-${i}`}>[MISSING] {item}</li>
                ))}
                {latest.risks.map((item, i) => (
                  <li key={`rk-${i}`}>[RISK] {item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div
            style={{
              marginTop: "14px",
              padding: "12px",
              borderRadius: "8px",
              background: "rgba(11, 15, 25, 0.55)",
              border: "1px solid var(--border-subtle)",
              fontSize: "0.85rem",
            }}
          >
            <div>
              <strong>Suggested Alternative:</strong> {latest.suggested_alternative}
            </div>
            <div style={{ marginTop: "6px", color: "var(--text-secondary)" }}>
              <strong>Confidence Limitations:</strong> {latest.confidence_limitations}
            </div>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="Assessment History">
          <EmptyState
            title="No assessments recorded in this mode"
            description="Submit the form above or click a preset to inspect all 10 mandatory feasibility fields."
          />
        </SectionCard>
      )}
    </div>
  );
}

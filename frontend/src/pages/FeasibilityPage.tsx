import { useState } from "react";
import {
  EmptyState,
  EvidenceCard,
  PageHeader,
  StatusBadge,
  toneForStatus,
} from "../components/ObservatoryUi";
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeAssessment =
    assessments.find((a) => a.id === selectedId) ?? assessments[0] ?? null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSelectedId(null);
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
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Feasibility Lab"
        title="Module A — Feasibility Gate"
        subtitle="Separates verified facts, assumptions, and effort estimates before committing to impossible or under-specified requests."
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
      />

      <div className="two-col-grid">
        <EvidenceCard
          title="Requirement & Constraint Analyzer"
          subtitle="Cross-checks active Instruction Vault policies, hardware RAM, and tool availability."
        >
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "14px" }}>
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
                <label className="field-label" htmlFor="feas-tools">
                  Available Tools
                </label>
                <input
                  id="feas-tools"
                  className="input"
                  value={toolsText}
                  onChange={(e) => setToolsText(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="feas-constraints">
                  Constraints
                </label>
                <input
                  id="feas-constraints"
                  className="input"
                  value={constraintsText}
                  onChange={(e) => setConstraintsText(e.target.value)}
                />
              </div>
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

            <div className="two-col-grid">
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
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem" }}>
              <input
                type="checkbox"
                checked={requiresApi}
                onChange={(e) => setRequiresApi(e.target.checked)}
              />
              Requires External Paid API
            </label>

            <button type="submit" className="btn btn-prism" disabled={busy}>
              {busy ? "Evaluating Feasibility..." : `Run Feasibility Gate (${mode})`}
            </button>
          </form>
        </EvidenceCard>

        {activeAssessment ? (
          <EvidenceCard
            title={`Latest Assessment: ${activeAssessment.task_title}`}
            subtitle={`Complexity: ${activeAssessment.estimated_complexity} | Model: ${activeAssessment.model_used ?? "deterministic"}`}
            actions={
              <StatusBadge
                label={activeAssessment.decision}
                tone={toneForStatus(activeAssessment.decision)}
              />
            }
          >
            <p style={{ marginTop: 0, fontSize: "0.92rem" }}>{activeAssessment.reason}</p>

            <div style={{ display: "grid", gap: "10px" }}>
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "var(--accent-teal-dim)",
                  border: "1px solid rgba(53, 214, 180, 0.25)",
                }}
              >
                <strong style={{ fontSize: "0.78rem", color: "var(--accent-teal)" }}>
                  VERIFIED EVIDENCE &amp; FACTS
                </strong>
                {activeAssessment.evidence.length === 0 && activeAssessment.facts.length === 0 ? (
                  <p style={{ margin: "6px 0 0", fontSize: "0.82rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                    None flagged for this request.
                  </p>
                ) : (
                  <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.83rem" }}>
                    {activeAssessment.evidence.map((e, i) => (
                      <li key={`ev-${i}`}>{e}</li>
                    ))}
                    {activeAssessment.facts.map((f, i) => (
                      <li key={`fc-${i}`}>[FACT] {f}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "var(--accent-amber-dim)",
                  border: "1px solid rgba(255, 198, 109, 0.28)",
                }}
              >
                <strong style={{ fontSize: "0.78rem", color: "var(--accent-amber)" }}>
                  ASSUMPTIONS &amp; MISSING REQUIREMENTS
                </strong>
                {activeAssessment.assumptions.length === 0 && activeAssessment.missing_requirements.length === 0 ? (
                  <p style={{ margin: "6px 0 0", fontSize: "0.82rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                    None flagged for this request.
                  </p>
                ) : (
                  <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.83rem" }}>
                    {activeAssessment.assumptions.map((a, i) => (
                      <li key={`as-${i}`}>[ASSUMPTION] {a}</li>
                    ))}
                    {activeAssessment.missing_requirements.map((m, i) => (
                      <li key={`ms-${i}`}>[MISSING] {m}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "var(--accent-coral-dim)",
                  border: "1px solid rgba(255, 122, 144, 0.28)",
                }}
              >
                <strong style={{ fontSize: "0.78rem", color: "var(--accent-coral)" }}>
                  RISKS &amp; REQUIRED RESOURCES
                </strong>
                {activeAssessment.risks.length === 0 && activeAssessment.required_resources.length === 0 ? (
                  <p style={{ margin: "6px 0 0", fontSize: "0.82rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                    None flagged for this request.
                  </p>
                ) : (
                  <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.83rem" }}>
                    {activeAssessment.risks.map((r, i) => (
                      <li key={`rk-${i}`}>{r}</li>
                    ))}
                    {activeAssessment.required_resources.map((rr, i) => (
                      <li key={`rr-${i}`}>[RESOURCE] {rr}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: "0.83rem",
                }}
              >
                <div>
                  <strong>Estimates:</strong> {activeAssessment.estimates.join(" ")}
                </div>
                <div style={{ marginTop: "4px" }}>
                  <strong>Suggested Alternative:</strong> {activeAssessment.suggested_alternative}
                </div>
                <div style={{ marginTop: "4px", color: "var(--text-secondary)" }}>
                  <strong>Confidence Limitations:</strong> {activeAssessment.confidence_limitations}
                </div>
              </div>
            </div>
          </EvidenceCard>
        ) : (
          <EvidenceCard title="Assessment Verdict Dossier">
            <EmptyState
              title="No assessments recorded in this mode"
              description="Submit a requirement or select a preset to inspect all 10 mandatory feasibility fields."
            />
          </EvidenceCard>
        )}
      </div>

      {assessments.length > 1 ? (
        <EvidenceCard
          title={`Recent Feasibility Assessments (${assessments.length})`}
          subtitle="Click any past assessment to inspect its 10-field dossier."
        >
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {assessments.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`btn ${activeAssessment?.id === a.id ? "btn-selected" : ""}`}
                onClick={() => setSelectedId(a.id)}
              >
                <span>{a.task_title}</span>
                <StatusBadge label={a.decision} tone={toneForStatus(a.decision)} />
              </button>
            ))}
          </div>
        </EvidenceCard>
      ) : null}
    </div>
  );
}

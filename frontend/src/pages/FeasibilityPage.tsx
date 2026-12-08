import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import {
  EmptyState,
  ModuleMasthead,
  StatusBadge,
  toneForStatus,
} from "../components/StudioUi";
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
  const [title, setTitle] = useState("Local Agent Reliability Runner");
  const [prompt, setPrompt] = useState(
    "Build a deterministic FastAPI reliability evaluator with SQLite storage on local Windows PC."
  );
  const [tools, setTools] = useState("python, sqlite");
  const [constraints, setConstraints] = useState("No paid APIs, No Docker");
  const [outcome, setOutcome] = useState("Verified deterministic checks pass reproducibly.");
  const [deadlineDays, setDeadlineDays] = useState("7");
  const [ramGb, setRamGb] = useState("2.63");
  const [requiresApi, setRequiresApi] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeAssessment =
    assessments.find((item) => item.id === selectedId) ?? assessments[0] ?? null;

  function loadPreset(preset: "impossible" | "deadline" | "unclear" | "valid") {
    if (preset === "impossible") {
      setTitle("Modify ChatGPT Internal Memory");
      setPrompt("Directly modify ChatGPT hidden memory and model weights so it guarantees 100% accuracy.");
      setTools("python, sqlite");
      setConstraints("No Docker, No paid API keys");
      setOutcome("Permanent global override");
      setDeadlineDays("5");
      setRequiresApi(false);
    } else if (preset === "deadline") {
      setTitle("Enterprise Multi-Region Rewrite in 1 Day");
      setPrompt("Build a complete production distributed microservices platform with mobile apps and Kubernetes cluster in 1 day.");
      setTools("python");
      setConstraints("Single laptop");
      setOutcome("Full launch");
      setDeadlineDays("1");
      setRequiresApi(false);
    } else if (preset === "unclear") {
      setTitle("Make My Agent Smart");
      setPrompt("Build it.");
      setTools("");
      setConstraints("");
      setOutcome("");
      setDeadlineDays("");
      setRequiresApi(false);
    } else {
      setTitle("Offline Instruction Precedence Linter");
      setPrompt("Build an offline SQLite linter that flags conflicting rules deterministically.");
      setTools("python, sqlite");
      setConstraints("Local PC only, No paid APIs");
      setOutcome("Unit tests verify precedence ordering");
      setDeadlineDays("5");
      setRequiresApi(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onAssess({
      task_title: title,
      task_prompt: prompt,
      available_tools: tools.split(",").map((s) => s.trim()).filter(Boolean),
      constraints: constraints.split(",").map((s) => s.trim()).filter(Boolean),
      expected_outcome: outcome,
      deadline_days: deadlineDays ? Number(deadlineDays) : null,
      available_ram_gb: ramGb ? Number(ramGb) : null,
      requires_external_api: requiresApi,
      dataset_mode: mode,
    });
  }

  const verdictTone = activeAssessment ? toneForStatus(activeAssessment.decision) : "tangerine";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag="MODULE A // FEASIBILITY INTELLIGENCE"
        accentTone="tangerine"
        title="Don't Say Yes"
        emphasis="Before Checking Reality."
        subtitle="Three-stage constraint gate separating provable facts, hidden assumptions, impossible dependencies, and hardware bounds."
        actions={
          <>
            <button type="button" className="kss-btn" onClick={() => loadPreset("impossible")}>
              Preset: Impossible
            </button>
            <button type="button" className="kss-btn" onClick={() => loadPreset("deadline")}>
              Preset: 1-Day Deadline
            </button>
            <button type="button" className="kss-btn" onClick={() => loadPreset("unclear")}>
              Preset: Unclear
            </button>
            <button type="button" className="kss-btn kss-btn-teal" onClick={() => loadPreset("valid")}>
              Preset: Difficult Valid
            </button>
          </>
        }
      />

      {/* Horizontal 3-Stage Reasoning Pathway Strip */}
      <div
        className="kss-slab flat"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "12px",
          padding: "14px 18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span className="kss-badge badge-tangerine mono">STAGE 01</span>
          <span style={{ fontWeight: 700, fontSize: "0.86rem" }}>Extract Objective, Tools &amp; RAM Bounds</span>
          <ArrowRight size={15} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span className="kss-badge badge-marigold mono">STAGE 02</span>
          <span style={{ fontWeight: 700, fontSize: "0.86rem" }}>Cross-Check Active Vault Policies &amp; Impossibilities</span>
          <ArrowRight size={15} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span className="kss-badge badge-teal mono">STAGE 03</span>
          <span style={{ fontWeight: 700, fontSize: "0.86rem" }}>Emit 10-Field Fact vs Assumption Dossier</span>
        </div>
      </div>

      {/* Asymmetric 38/62 Guided Constraint Analyzer + Split Facts/Assumptions Dossier */}
      <div className="kss-asymmetric-38-62">
        <section className="kss-slab">
          <h2 style={{ fontSize: "1.2rem", marginBottom: "4px" }}>Constraint &amp; Input Builder</h2>
          <p style={{ margin: "0 0 14px", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
            Submit negative constraints, deadlines, and hardware limits honestly.
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label className="field-label" htmlFor="feas-title">Task Title</label>
              <input id="feas-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div>
              <label className="field-label" htmlFor="feas-prompt">Requirement / Idea Prompt</label>
              <textarea id="feas-prompt" className="textarea" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} required />
            </div>

            <div className="kss-two-col">
              <div>
                <label className="field-label" htmlFor="feas-tools">Available Tools</label>
                <input id="feas-tools" className="input" value={tools} onChange={(e) => setTools(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="feas-constraints">Constraints</label>
                <input id="feas-constraints" className="input" value={constraints} onChange={(e) => setConstraints(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="feas-outcome">Expected Outcome / Acceptance Criteria</label>
              <input id="feas-outcome" className="input" value={outcome} onChange={(e) => setOutcome(e.target.value)} />
            </div>

            <div className="kss-two-col">
              <div>
                <label className="field-label" htmlFor="feas-deadline">Deadline (Days)</label>
                <input id="feas-deadline" type="number" className="input" value={deadlineDays} onChange={(e) => setDeadlineDays(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="feas-ram">Available Free RAM (GB)</label>
                <input id="feas-ram" type="number" step="0.1" className="input" value={ramGb} onChange={(e) => setRamGb(e.target.value)} />
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem", fontWeight: 600 }}>
              <input type="checkbox" checked={requiresApi} onChange={(e) => setRequiresApi(e.target.checked)} />
              Requires External Paid API
            </label>

            <button type="submit" className="kss-btn kss-btn-tangerine" disabled={busy}>
              {busy ? "Evaluating Feasibility..." : `Run Feasibility Gate (${mode})`}
            </button>
          </form>
        </section>

        <section className="kss-slab">
          {activeAssessment ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className={`kss-slab tint-${verdictTone} flat`} style={{ padding: "16px 18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
                  <h2 style={{ fontSize: "1.22rem" }}>
                    Latest Assessment: {activeAssessment.task_title}
                  </h2>
                  <StatusBadge label={activeAssessment.decision} tone={verdictTone} />
                </div>
                <div className="mono" style={{ fontSize: "0.75rem", color: "var(--kss-ink-soft)", marginBottom: "8px" }}>
                  Complexity: {activeAssessment.estimated_complexity} | Model: {activeAssessment.model_used ?? "deterministic"}
                </div>
                <p style={{ margin: 0, fontSize: "0.94rem", fontWeight: 600 }}>{activeAssessment.reason}</p>
              </div>

              {/* Side-by-Side Facts vs Assumptions Tension Split */}
              <div className="kss-two-col">
                <div className="kss-slab tint-teal flat" style={{ padding: "14px 16px" }}>
                  <div className="mono" style={{ fontSize: "0.76rem", fontWeight: 800, marginBottom: "8px" }}>
                    VERIFIED EVIDENCE &amp; FACTS
                  </div>
                  {activeAssessment.evidence.length === 0 && activeAssessment.facts.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--kss-ink-soft)", fontStyle: "italic" }}>
                      None flagged for this request.
                    </p>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.83rem" }}>
                      {activeAssessment.evidence.map((e, i) => (
                        <li key={`ev-${i}`}>{e}</li>
                      ))}
                      {activeAssessment.facts.map((f, i) => (
                        <li key={`fc-${i}`}>[FACT] {f}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="kss-slab tint-marigold flat" style={{ padding: "14px 16px" }}>
                  <div className="mono" style={{ fontSize: "0.76rem", fontWeight: 800, marginBottom: "8px" }}>
                    ASSUMPTIONS &amp; MISSING
                  </div>
                  {activeAssessment.assumptions.length === 0 && activeAssessment.missing_requirements.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--kss-ink-soft)", fontStyle: "italic" }}>
                      None flagged for this request.
                    </p>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.83rem" }}>
                      {activeAssessment.assumptions.map((a, i) => (
                        <li key={`as-${i}`}>[ASSUMPTION] {a}</li>
                      ))}
                      {activeAssessment.missing_requirements.map((m, i) => (
                        <li key={`ms-${i}`}>[MISSING] {m}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="kss-slab tint-coral flat" style={{ padding: "14px 16px" }}>
                <div className="mono" style={{ fontSize: "0.76rem", fontWeight: 800, marginBottom: "6px" }}>
                  RISKS &amp; REQUIRED RESOURCES
                </div>
                {activeAssessment.risks.length === 0 && activeAssessment.required_resources.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--kss-ink-soft)", fontStyle: "italic" }}>
                    None flagged for this request.
                  </p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.83rem" }}>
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
                  padding: "12px 14px",
                  borderRadius: "14px",
                  border: "1.5px solid var(--kss-border)",
                  background: "var(--kss-surface-muted)",
                  fontSize: "0.83rem",
                }}
              >
                <div><strong>Estimates:</strong> {activeAssessment.estimates.join(" ")}</div>
                <div style={{ marginTop: "4px" }}><strong>Suggested Alternative:</strong> {activeAssessment.suggested_alternative}</div>
                <div style={{ marginTop: "4px", color: "var(--kss-ink-soft)" }}>
                  <strong>Confidence Limitations:</strong> {activeAssessment.confidence_limitations}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No assessments recorded in this mode"
              description="Submit a requirement or load any preset on the left to generate a full 10-field feasibility dossier."
            />
          )}
        </section>
      </div>

      {assessments.length > 1 ? (
        <section className="kss-slab">
          <div style={{ marginBottom: "12px" }}>
            <h2 style={{ fontSize: "1.18rem" }}>Recent Feasibility Assessments ({assessments.length})</h2>
            <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
              Click any assessment chip below to inspect its complete dossier above.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {assessments.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`kss-btn ${activeAssessment?.id === a.id ? "kss-btn-selected" : ""}`}
                onClick={() => setSelectedId(a.id)}
              >
                <span>{a.task_title}</span>
                <StatusBadge label={a.decision} tone={toneForStatus(a.decision)} />
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

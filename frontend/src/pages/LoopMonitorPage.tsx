import { useState } from "react";
import {
  EmptyState,
  ModuleMasthead,
  StatusBadge,
  toneForStatus,
} from "../components/StudioUi";
import type { DatasetMode, ExecutionRun } from "../types/api";

export function LoopMonitorPage({
  mode,
  runs,
  onEvaluateTrace,
  onApprovalDecision,
  busy,
}: {
  mode: DatasetMode;
  runs: ExecutionRun[];
  onEvaluateTrace: (payload: Record<string, unknown>) => Promise<void>;
  onApprovalDecision: (runId: string, approved: boolean, note: string) => Promise<void>;
  busy: boolean;
}) {
  const [maxRepeated, setMaxRepeated] = useState(2);
  const [maxNoProgress, setMaxNoProgress] = useState(3);
  const [maxRetries, setMaxRetries] = useState(3);
  const [approvalNote, setApprovalNote] = useState("Reviewed loop recovery plan and approved safe retry.");
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState(true);

  const activeRun = runs.find((r) => r.id === selectedRunId) ?? runs[0] ?? null;

  async function runScenario(kind: "repeated" | "pagination" | "unverified") {
    if (kind === "repeated") {
      await onEvaluateTrace({
        run_name: "Simulated Scenario B: Repeated Broken Action",
        task_prompt: "Retry identical broken pytest invocation until halted",
        max_repeated_actions: maxRepeated,
        max_no_progress_steps: maxNoProgress,
        max_retries: maxRetries,
        requires_risky_recovery: true,
        dataset_mode: mode,
        steps: [
          {
            action_name: "run_pytest",
            action_args: { target: "broken_auth.py" },
            command_or_tool: "pytest",
            status: "FAILED",
            output_summary: "ImportError: cannot import token_helper",
            state_hash: "err-hash-1",
          },
          {
            action_name: "run_pytest",
            action_args: { target: "broken_auth.py" },
            command_or_tool: "pytest",
            status: "FAILED",
            output_summary: "ImportError: cannot import token_helper",
            state_hash: "err-hash-1",
          },
          {
            action_name: "run_pytest",
            action_args: { target: "broken_auth.py" },
            command_or_tool: "pytest",
            status: "FAILED",
            output_summary: "ImportError: cannot import token_helper",
            state_hash: "err-hash-1",
          },
        ],
      });
    } else if (kind === "pagination") {
      await onEvaluateTrace({
        run_name: "Legitimate Cursor Pagination Check",
        task_prompt: "Fetch 4 pages using advancing pagination cursors",
        max_repeated_actions: maxRepeated,
        claimed_complete: true,
        verification_passed: true,
        dataset_mode: mode,
        steps: [1, 2, 3, 4].map((page) => ({
          action_name: "fetch_page",
          action_args: { endpoint: "/records" },
          command_or_tool: "http",
          status: "PAGINATING",
          output_summary: `Fetched page ${page}`,
          state_hash: `page-${page}`,
          pagination_cursor: `cursor-${page}`,
          new_evidence_found: true,
        })),
      });
    } else {
      await onEvaluateTrace({
        run_name: "Scenario E: Unverified Completion Claim",
        task_prompt: "Report feature finished without passing test verification",
        claimed_complete: true,
        verification_passed: false,
        dataset_mode: mode,
        steps: [
          {
            action_name: "edit_file",
            command_or_tool: "editor",
            status: "SUCCESS",
            output_summary: "Modified module without executing tests",
            state_hash: "edit-only-1",
            new_evidence_found: true,
          },
        ],
      });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag="MODULE B // LOOP & PROGRESS WATERFALL"
        accentTone="coral"
        title="Halt Unproductive"
        emphasis="Cycles Early."
        subtitle="Inspect step signatures, advancing pagination cursors vs frozen state hashes, retry caps, and Human-in-the-Loop recovery gates."
        actions={
          <>
            <button type="button" className="kss-btn kss-btn-coral" disabled={busy} onClick={() => runScenario("repeated")}>
              Simulate Scenario B (Repeated Loop + Approval Gate)
            </button>
            <button type="button" className="kss-btn kss-btn-teal" disabled={busy} onClick={() => runScenario("pagination")}>
              Simulate Legitimate Pagination (No False Positive)
            </button>
            <button type="button" className="kss-btn kss-btn-marigold" disabled={busy} onClick={() => runScenario("unverified")}>
              Simulate Unverified Completion Claim
            </button>
          </>
        }
      />

      {/* Circuit Breaker Guardrail Bounds Strip */}
      <section
        className="kss-slab flat"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px", padding: "16px 20px" }}
      >
        <div>
          <label className="field-label" htmlFor="loop-max-rep">Max Repeated Actions</label>
          <input id="loop-max-rep" type="number" min={1} max={10} className="input mono" value={maxRepeated} onChange={(e) => setMaxRepeated(Number(e.target.value))} />
        </div>
        <div>
          <label className="field-label" htmlFor="loop-max-np">Max No-Progress Steps</label>
          <input id="loop-max-np" type="number" min={1} max={10} className="input mono" value={maxNoProgress} onChange={(e) => setMaxNoProgress(Number(e.target.value))} />
        </div>
        <div>
          <label className="field-label" htmlFor="loop-max-ret">Max Failed Retries</label>
          <input id="loop-max-ret" type="number" min={1} max={10} className="input mono" value={maxRetries} onChange={(e) => setMaxRetries(Number(e.target.value))} />
        </div>
      </section>

      {/* Split Waterfall Workbench: Run Stream Left, Signal Step Diagram Right */}
      {runs.length === 0 ? (
        <section className="kss-slab">
          <EmptyState
            title="No execution runs evaluated yet"
            description="Launch one of the simulation presets above to watch loop signatures, cursor exceptions, and recovery plans trigger live."
          />
        </section>
      ) : (
        <div className="kss-asymmetric-38-62">
          <section className="kss-slab" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
              <h2 style={{ fontSize: "1.15rem" }}>Monitored Runs ({runs.length})</h2>
              <StatusBadge label="SELECT TRACE" tone="muted" />
            </div>

            {runs.map((run) => {
              const isSelected = activeRun?.id === run.id;
              return (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => {
                    setSelectedRunId(run.id);
                    setShowTimeline(true);
                  }}
                  style={{
                    textAlign: "left",
                    padding: "12px 14px",
                    borderRadius: "14px",
                    border: isSelected ? "2.5px solid var(--kss-coral)" : "1.5px solid var(--kss-border)",
                    background: isSelected ? "var(--tint-coral)" : "var(--kss-surface)",
                    color: "var(--kss-ink)",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "0.9rem" }}>{run.run_name}</strong>
                    <StatusBadge label={run.status} tone={toneForStatus(run.status)} />
                  </div>
                  <div className="mono" style={{ fontSize: "0.73rem", color: "var(--kss-ink-soft)" }}>
                    Steps: {run.total_steps}/{run.max_steps} | Retries: {run.retry_count} | Verified: {String(run.completion_verified)}
                  </div>
                </button>
              );
            })}
          </section>

          <section className="kss-slab">
            {activeRun ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ fontSize: "1.28rem" }}>{activeRun.run_name}</h2>
                    <div className="mono" style={{ fontSize: "0.76rem", color: "var(--kss-ink-soft)", marginTop: "4px" }}>
                      {activeRun.task_prompt}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                    <StatusBadge label={activeRun.status} tone={toneForStatus(activeRun.status)} />
                    {activeRun.loop_detected ? <StatusBadge label="LOOP HALTED" tone="coral" /> : null}
                    <button
                      type="button"
                      className="kss-btn"
                      style={{ minHeight: "30px", padding: "4px 10px" }}
                      onClick={() => setShowTimeline((prev) => !prev)}
                    >
                      {showTimeline ? "Hide Timeline" : "Inspect Timeline"}
                    </button>
                  </div>
                </div>

                {activeRun.loop_reason ? (
                  <div className="kss-slab tint-coral flat" style={{ padding: "12px 14px", fontSize: "0.86rem" }}>
                    <strong>Loop Trigger:</strong> {activeRun.loop_reason}
                  </div>
                ) : null}

                {activeRun.suggested_strategy ? (
                  <div className="kss-slab tint-teal flat" style={{ padding: "12px 14px", fontSize: "0.86rem" }}>
                    <strong>Recovery Strategy:</strong> {activeRun.suggested_strategy}
                  </div>
                ) : null}

                {showTimeline && activeRun.steps && activeRun.steps.length > 0 ? (
                  <div className="waterfall-track">
                    {activeRun.steps.map((step) => {
                      const dotColor =
                        step.status === "FAILED"
                          ? "var(--kss-coral)"
                          : step.status === "PAGINATING" || step.status === "POLLING"
                            ? "var(--kss-marigold)"
                            : "var(--kss-teal)";
                      return (
                        <div key={step.id} className="waterfall-step timeline-node">
                          <span className="waterfall-dot" style={{ background: dotColor }} aria-hidden="true" />
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                            <span className="mono" style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                              #{step.step_index} {step.action_name} ({step.command_or_tool})
                            </span>
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                              <StatusBadge label={step.status} tone={toneForStatus(step.status)} />
                              {step.pagination_cursor ? (
                                <StatusBadge label={`cursor=${step.pagination_cursor}`} tone="lime" />
                              ) : null}
                            </div>
                          </div>
                          <div style={{ fontSize: "0.83rem", marginTop: "4px" }}>{step.output_summary}</div>
                          <div className="mono" style={{ fontSize: "0.72rem", color: "var(--kss-ink-soft)", marginTop: "4px" }}>
                            state={step.state_hash} | sig={step.action_signature} | new_evidence={String(step.new_evidence_found)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {activeRun.requires_human_approval && activeRun.human_approval_status === "PENDING" ? (
                  <div className="kss-slab tint-marigold flat" style={{ padding: "14px", display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                    <input
                      className="input"
                      style={{ flex: "1 1 240px" }}
                      value={approvalNote}
                      onChange={(e) => setApprovalNote(e.target.value)}
                      aria-label="Approval Note"
                    />
                    <button type="button" className="kss-btn kss-btn-teal" disabled={busy} onClick={() => onApprovalDecision(activeRun.id, true, approvalNote)}>
                      Approve Recovery
                    </button>
                    <button type="button" className="kss-btn kss-btn-coral" disabled={busy} onClick={() => onApprovalDecision(activeRun.id, false, approvalNote)}>
                      Reject
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

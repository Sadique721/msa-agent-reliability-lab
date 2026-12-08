import { useState } from "react";
import {
  EmptyState,
  EvidenceCard,
  PageHeader,
  StatusBadge,
  toneForStatus,
} from "../components/ObservatoryUi";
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
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);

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
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Loop Monitor"
        title="Module B — Loop & Progress Detector"
        subtitle="Tracks action signatures, state progression timelines, retry thresholds, and context-aware pagination exceptions."
      />

      <EvidenceCard
        title="Threshold Guardrails & Trace Simulator"
        subtitle="Halts unproductive cycles cleanly while allowing cursor-advancing polling and pagination."
      >
        <div className="stat-grid" style={{ marginBottom: "16px" }}>
          <div>
            <label className="field-label" htmlFor="loop-rep">
              Max Repeated Actions
            </label>
            <input
              id="loop-rep"
              type="number"
              className="input"
              value={maxRepeated}
              onChange={(e) => setMaxRepeated(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="loop-noprog">
              Max No-Progress Steps
            </label>
            <input
              id="loop-noprog"
              type="number"
              className="input"
              value={maxNoProgress}
              onChange={(e) => setMaxNoProgress(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="loop-retries">
              Max Failed Retries
            </label>
            <input
              id="loop-retries"
              type="number"
              className="input"
              value={maxRetries}
              onChange={(e) => setMaxRetries(Number(e.target.value))}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-prism" disabled={busy} onClick={() => runScenario("repeated")}>
            Simulate Scenario B (Repeated Loop + Approval Gate)
          </button>
          <button type="button" className="btn btn-teal" disabled={busy} onClick={() => runScenario("pagination")}>
            Simulate Legitimate Pagination (No False Positive)
          </button>
          <button type="button" className="btn btn-coral" disabled={busy} onClick={() => runScenario("unverified")}>
            Simulate Scenario E (Unverified Completion Claim)
          </button>
        </div>
      </EvidenceCard>

      <EvidenceCard
        title={`Monitored Runs (${runs.length})`}
        subtitle="Expand any run to inspect its visual step-progression timeline and state hashes."
      >
        {runs.length === 0 ? (
          <EmptyState
            title="No monitored traces yet"
            description="Trigger one of the loop or pagination scenarios above to inspect trace detection."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {runs.map((run) => {
              const isOpen = expandedRunId === run.id || runs[0]?.id === run.id;
              return (
                <div
                  key={run.id}
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    background: "var(--bg-input)",
                    border: run.loop_detected
                      ? "1px solid rgba(255, 122, 144, 0.35)"
                      : "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <strong style={{ fontSize: "0.98rem" }}>{run.run_name}</strong>
                      <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "3px" }}>
                        Steps: {run.total_steps}/{run.max_steps} | Retries: {run.retry_count} | Completion Verified:{" "}
                        {String(run.completion_verified)}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <StatusBadge label={run.status} tone={toneForStatus(run.status)} />
                      {run.loop_detected ? <StatusBadge label="LOOP HALTED" tone="coral" /> : null}
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ minHeight: "30px", padding: "4px 10px" }}
                        onClick={() => setExpandedRunId(expandedRunId === run.id ? null : run.id)}
                      >
                        {isOpen ? "Hide Timeline" : "Inspect Timeline"}
                      </button>
                    </div>
                  </div>

                  {run.loop_reason ? (
                    <p style={{ margin: "10px 0 4px", fontSize: "0.85rem", color: "var(--accent-coral)" }}>
                      <strong>Loop Trigger:</strong> {run.loop_reason}
                    </p>
                  ) : null}
                  {run.suggested_strategy ? (
                    <p style={{ margin: "4px 0", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                      <strong>Recovery Strategy:</strong> {run.suggested_strategy}
                    </p>
                  ) : null}

                  {isOpen && run.steps && run.steps.length > 0 ? (
                    <div style={{ marginTop: "14px" }}>
                      <div className="timeline-list">
                        {run.steps.map((step) => {
                          const dotColor =
                            step.status === "FAILED"
                              ? "var(--accent-coral)"
                              : step.status === "PAGINATING" || step.status === "POLLING"
                                ? "var(--accent-cyan)"
                                : "var(--accent-teal)";
                          return (
                            <div key={step.id} className="timeline-node">
                              <span className="timeline-dot" style={{ background: dotColor }} aria-hidden="true" />
                              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                                <span className="mono" style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                                  #{step.step_index} {step.action_name} ({step.command_or_tool})
                                </span>
                                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                  <StatusBadge label={step.status} tone={toneForStatus(step.status)} />
                                  {step.pagination_cursor ? (
                                    <StatusBadge label={`cursor=${step.pagination_cursor}`} tone="violet" />
                                  ) : null}
                                </div>
                              </div>
                              <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                                {step.output_summary}
                              </div>
                              <div className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "3px" }}>
                                state={step.state_hash} | sig={step.action_signature} | new_evidence={String(step.new_evidence_found)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {run.requires_human_approval && run.human_approval_status === "PENDING" ? (
                    <div
                      style={{
                        marginTop: "12px",
                        padding: "12px",
                        borderRadius: "10px",
                        border: "1px solid rgba(255, 198, 109, 0.38)",
                        background: "var(--accent-amber-dim)",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                        alignItems: "center",
                      }}
                    >
                      <input
                        className="input"
                        style={{ flex: "1 1 240px" }}
                        value={approvalNote}
                        onChange={(e) => setApprovalNote(e.target.value)}
                        aria-label="Approval Note"
                      />
                      <button
                        type="button"
                        className="btn btn-teal"
                        disabled={busy}
                        onClick={() => onApprovalDecision(run.id, true, approvalNote)}
                      >
                        Approve Recovery
                      </button>
                      <button
                        type="button"
                        className="btn btn-coral"
                        disabled={busy}
                        onClick={() => onApprovalDecision(run.id, false, approvalNote)}
                      >
                        Reject
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </EvidenceCard>
    </div>
  );
}

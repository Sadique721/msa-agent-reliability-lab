import { useState } from "react";
import { EmptyState, SectionCard, StatusBadge, toneForDecision } from "../components/StitchUi";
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
      <SectionCard
        title="Module B — Loop & Progress Detector"
        subtitle="Detects repeated identical actions, unchanged state cycles, excessive retries, and unverified completion claims while allowing legitimate pagination."
      >
        <div className="stat-grid" style={{ marginBottom: "14px" }}>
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
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => runScenario("repeated")}>
            Simulate Scenario B (Repeated Loop + Approval Gate)
          </button>
          <button type="button" className="btn btn-success" disabled={busy} onClick={() => runScenario("pagination")}>
            Simulate Legitimate Pagination (No False Positive)
          </button>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => runScenario("unverified")}>
            Simulate Scenario E (Unverified Completion Claim)
          </button>
        </div>
      </SectionCard>

      <SectionCard title={`Monitored Runs (${runs.length})`} subtitle="Full step traces and recovery decisions">
        {runs.length === 0 ? (
          <EmptyState
            title="No monitored traces yet"
            description="Trigger one of the loop or pagination scenarios above to inspect trace detection."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {runs.map((run) => (
              <div
                key={run.id}
                style={{
                  padding: "14px",
                  borderRadius: "10px",
                  background: "rgba(11, 15, 25, 0.55)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                  <div>
                    <strong>{run.run_name}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      Steps: {run.total_steps} | Retries: {run.retry_count} | Completion Verified:{" "}
                      {String(run.completion_verified)}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <StatusBadge label={run.status} tone={toneForDecision(run.status)} />
                    {run.loop_detected ? <StatusBadge label="LOOP HALTED" tone="danger" /> : null}
                  </div>
                </div>

                {run.loop_reason ? (
                  <p style={{ margin: "8px 0 4px", fontSize: "0.85rem", color: "#fca5a5" }}>
                    <strong>Reason:</strong> {run.loop_reason}
                  </p>
                ) : null}
                {run.suggested_strategy ? (
                  <p style={{ margin: "4px 0", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                    <strong>Suggested Strategy:</strong> {run.suggested_strategy}
                  </p>
                ) : null}

                {run.requires_human_approval && run.human_approval_status === "PENDING" ? (
                  <div
                    style={{
                      marginTop: "10px",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid rgba(245, 158, 11, 0.35)",
                      background: "rgba(245, 158, 11, 0.08)",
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
                      className="btn btn-success"
                      disabled={busy}
                      onClick={() => onApprovalDecision(run.id, true, approvalNote)}
                    >
                      Approve Recovery
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busy}
                      onClick={() => onApprovalDecision(run.id, false, approvalNote)}
                    >
                      Reject
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

import { useState } from "react";
import { EmptyState, SectionCard, StatusBadge, toneForDecision } from "../components/StitchUi";
import type {
  DatasetMode,
  Instruction,
  InstructionConflict,
  InstructionResolution,
  InstructionVersion,
} from "../types/api";

export function InstructionVaultPage({
  mode,
  instructions,
  conflicts,
  resolution,
  onCreate,
  onApprove,
  onDisable,
  onRestore,
  onResolveConflict,
  onInspectVersions,
  selectedVersions,
  busy,
}: {
  mode: DatasetMode;
  instructions: Instruction[];
  conflicts: InstructionConflict[];
  resolution: InstructionResolution | null;
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
  onApprove: (id: string) => Promise<void>;
  onDisable: (id: string) => Promise<void>;
  onRestore: (id: string, versionNumber: number) => Promise<void>;
  onResolveConflict: (conflictId: string, winningId: string) => Promise<void>;
  onInspectVersions: (id: string) => Promise<void>;
  selectedVersions: InstructionVersion[];
  busy: boolean;
}) {
  const [title, setTitle] = useState("Require Verified Evidence Before Success");
  const [content, setContent] = useState("Always reference passing automated tests before reporting completion.");
  const [category, setCategory] = useState("PROJECT");
  const [scope, setScope] = useState("workspace");
  const [priority, setPriority] = useState(60);
  const [userApproved, setUserApproved] = useState(true);
  const [reason, setReason] = useState("Prevent unverified completion promises");

  const openConflicts = conflicts.filter((c) => c.resolution_status === "OPEN");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onCreate({
      title,
      content,
      category,
      scope,
      priority,
      user_approved: userApproved,
      approved_by: userApproved ? "Md Sadique Amin" : null,
      source: "dashboard-ui",
      reason,
      dataset_mode: mode,
    });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionCard
        title="Module C — Persistent Instruction Vault"
        subtitle="Immutable version history, deterministic precedence (SECURITY > TASK > PROJECT > SESSION > GLOBAL > PREFERENCE), and stored vs supplied verification."
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="two-col-grid">
            <div>
              <label className="field-label" htmlFor="vault-title">
                Instruction Title
              </label>
              <input
                id="vault-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="two-col-grid">
              <div>
                <label className="field-label" htmlFor="vault-cat">
                  Category
                </label>
                <select
                  id="vault-cat"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="SECURITY">SECURITY</option>
                  <option value="TASK">TASK</option>
                  <option value="PROJECT">PROJECT</option>
                  <option value="SESSION">SESSION</option>
                  <option value="GLOBAL">GLOBAL</option>
                  <option value="PREFERENCE">PREFERENCE</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="vault-prio">
                  Priority (1-99)
                </label>
                <input
                  id="vault-prio"
                  type="number"
                  min={1}
                  max={99}
                  className="input"
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="vault-content">
              Instruction Directive
            </label>
            <textarea
              id="vault-content"
              className="textarea"
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <div className="two-col-grid">
            <div>
              <label className="field-label" htmlFor="vault-scope">
                Scope
              </label>
              <input
                id="vault-scope"
                className="input"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="vault-reason">
                Source / Reason
              </label>
              <input
                id="vault-reason"
                className="input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem" }}>
              <input
                type="checkbox"
                checked={userApproved}
                onChange={(e) => setUserApproved(e.target.checked)}
              />
              User Approved Immediately
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Save Instruction ({mode})
            </button>
          </div>
        </form>
      </SectionCard>

      {openConflicts.length > 0 ? (
        <SectionCard
          title={`Open Equal-Priority Conflicts (${openConflicts.length})`}
          subtitle="Equal-priority clashes are flagged explicitly instead of silently guessing."
        >
          {openConflicts.map((c) => (
            <div
              key={c.id}
              style={{
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                background: "rgba(239, 68, 68, 0.08)",
                marginBottom: "10px",
              }}
            >
              <div style={{ fontSize: "0.86rem", marginBottom: "8px" }}>{c.conflict_reason}</div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={busy}
                  onClick={() => onResolveConflict(c.id, c.instruction_a_id)}
                >
                  Choose Instruction A
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={busy}
                  onClick={() => onResolveConflict(c.id, c.instruction_b_id)}
                >
                  Choose Instruction B
                </button>
              </div>
            </div>
          ))}
        </SectionCard>
      ) : null}

      {resolution ? (
        <SectionCard
          title="Resolved Active Execution Set"
          subtitle={resolution.summary}
          actions={
            <StatusBadge
              label={resolution.has_blocking_conflicts ? "BLOCKING CONFLICTS" : "RESOLVED CLEAN"}
              tone={resolution.has_blocking_conflicts ? "danger" : "success"}
            />
          }
        >
          <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "8px" }}>
            Precedence Order: <span className="mono">{resolution.precedence_order.join(" > ")}</span>
          </div>
          {resolution.overridden_instructions.length > 0 ? (
            <ul style={{ margin: "0 0 10px", paddingLeft: "18px", fontSize: "0.82rem", color: "#fde68a" }}>
              {resolution.overridden_instructions.map((ov, i) => (
                <li key={`ov-${i}`}>{ov.reason}</li>
              ))}
            </ul>
          ) : null}
        </SectionCard>
      ) : null}

      <SectionCard title={`Instruction Ledger (${instructions.length})`}>
        {instructions.length === 0 ? (
          <EmptyState
            title="No instructions stored in this mode"
            description="Create a rule above to track immutable versions and model delivery verification."
          />
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title & Directive</th>
                  <th>Tier / Rank</th>
                  <th>Status</th>
                  <th>Delivery State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {instructions.map((inst) => (
                  <tr key={inst.id}>
                    <td>
                      <strong>{inst.title}</strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{inst.content}</div>
                      <div className="mono" style={{ fontSize: "0.74rem", color: "#64748b" }}>
                        v{inst.current_version} | topic={inst.topic_key} | polarity={inst.polarity}
                      </div>
                    </td>
                    <td>
                      <StatusBadge label={inst.category} tone="info" />
                      <div className="mono" style={{ fontSize: "0.75rem", marginTop: "4px" }}>
                        rank {inst.effective_rank}
                      </div>
                    </td>
                    <td>
                      <StatusBadge label={inst.status} tone={toneForDecision(inst.status)} />
                    </td>
                    <td>
                      <StatusBadge
                        label={inst.supplied_to_model ? "SUPPLIED_TO_MODEL" : "STORED_ONLY"}
                        tone={inst.supplied_to_model ? "success" : "muted"}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {!inst.user_approved ? (
                          <button type="button" className="btn btn-success" onClick={() => onApprove(inst.id)}>
                            Approve
                          </button>
                        ) : null}
                        <button type="button" className="btn" onClick={() => onInspectVersions(inst.id)}>
                          Versions
                        </button>
                        {inst.status !== "DISABLED" ? (
                          <button type="button" className="btn btn-danger" onClick={() => onDisable(inst.id)}>
                            Disable
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => onRestore(inst.id, 1)}
                          >
                            Restore v1
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedVersions.length > 0 ? (
          <div style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid var(--border-subtle)" }}>
            <h4 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>Version History</h4>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              {selectedVersions.map((v) => (
                <li key={v.id}>
                  <span className="mono">v{v.version_number}</span> [{v.status}] — {v.change_note} ({v.created_at})
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}

import { useState } from "react";
import {
  ConfirmationDialog,
  EmptyState,
  EvidenceCard,
  PageHeader,
  StatusBadge,
  toneForStatus,
} from "../components/ObservatoryUi";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [pendingDisable, setPendingDisable] = useState<Instruction | null>(null);

  const openConflicts = conflicts.filter((c) => c.resolution_status === "OPEN");
  const filteredInstructions = instructions.filter(
    (inst) =>
      inst.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inst.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inst.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Instruction Vault"
        title="Module C — Persistent Instruction Vault"
        subtitle="Immutable version history, deterministic precedence, equal-priority conflict detection, and strict model-delivery verification."
      />

      <div className="two-col-grid">
        <EvidenceCard
          title="Register Persistent Instruction"
          subtitle="Approved rules cannot be silently overwritten or re-prioritized."
        >
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "14px" }}>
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
              <button type="submit" className="btn btn-prism" disabled={busy}>
                Save Instruction ({mode})
              </button>
            </div>
          </form>
        </EvidenceCard>

        <EvidenceCard
          title="Deterministic Precedence & Delivery State"
          subtitle={resolution?.summary ?? "Resolving instruction hierarchy..."}
          actions={
            resolution ? (
              <StatusBadge
                label={resolution.has_blocking_conflicts ? "BLOCKING CONFLICTS" : "RESOLVED CLEAN"}
                tone={resolution.has_blocking_conflicts ? "coral" : "teal"}
              />
            ) : null
          }
        >
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
            {(resolution?.precedence_order ?? ["SECURITY", "TASK", "PROJECT", "SESSION", "GLOBAL", "PREFERENCE"]).map(
              (tier, idx) => (
                <StatusBadge
                  key={tier}
                  label={`${idx + 1}. ${tier}`}
                  tone={idx === 0 ? "coral" : idx < 3 ? "violet" : "muted"}
                />
              )
            )}
          </div>

          <div
            style={{
              padding: "12px",
              borderRadius: "10px",
              background: "var(--bg-input)",
              border: "1px solid var(--border-subtle)",
              fontSize: "0.83rem",
              marginBottom: "12px",
            }}
          >
            <div>
              <strong>Honest Memory Guarantee:</strong> Storing a rule in SQLite marks it{" "}
              <code className="mono">STORED_ONLY_NOT_SUPPLIED</code>. Only rules explicitly injected into an active prompt
              receive <code className="mono">SUPPLIED_TO_MODEL</code>.
            </div>
            <div className="mono" style={{ marginTop: "6px", color: "var(--accent-cyan)" }}>
              Stored Active: {resolution?.stored_count ?? 0} | Actually Supplied to Model:{" "}
              {resolution?.supplied_to_model_count ?? 0}
            </div>
          </div>

          {resolution && resolution.overridden_instructions.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "var(--accent-amber)" }}>
              {resolution.overridden_instructions.map((ov, i) => (
                <li key={`ov-${i}`}>{ov.reason}</li>
              ))}
            </ul>
          ) : null}
        </EvidenceCard>
      </div>

      {openConflicts.length > 0 ? (
        <EvidenceCard
          title={`Open Equal-Priority Conflicts (${openConflicts.length})`}
          subtitle="Equal-priority clashes halt auto-resolution and require your explicit decision."
          actions={<StatusBadge label="ACTION REQUIRED" tone="coral" />}
        >
          {openConflicts.map((c) => (
            <div
              key={c.id}
              style={{
                padding: "14px",
                borderRadius: "10px",
                border: "1px solid rgba(255, 122, 144, 0.4)",
                background: "var(--accent-coral-dim)",
                marginBottom: "10px",
              }}
            >
              <div style={{ fontSize: "0.86rem", marginBottom: "10px" }}>{c.conflict_reason}</div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-teal"
                  disabled={busy}
                  onClick={() => onResolveConflict(c.id, c.instruction_a_id)}
                >
                  Choose Instruction A
                </button>
                <button
                  type="button"
                  className="btn btn-teal"
                  disabled={busy}
                  onClick={() => onResolveConflict(c.id, c.instruction_b_id)}
                >
                  Choose Instruction B
                </button>
              </div>
            </div>
          ))}
        </EvidenceCard>
      ) : null}

      <EvidenceCard
        title={`Instruction Ledger (${filteredInstructions.length}/${instructions.length})`}
        actions={
          <input
            className="input"
            style={{ width: "220px", minHeight: "34px" }}
            placeholder="Filter title or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Filter instructions"
          />
        }
      >
        {filteredInstructions.length === 0 ? (
          <EmptyState
            title="No instructions match this filter"
            description="Create a rule above or clear your search filter."
          />
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title &amp; Directive</th>
                  <th>Tier / Rank</th>
                  <th>Status</th>
                  <th>Model Delivery</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInstructions.map((inst) => (
                  <tr key={inst.id}>
                    <td>
                      <strong>{inst.title}</strong>
                      <div style={{ fontSize: "0.81rem", color: "var(--text-secondary)" }}>{inst.content}</div>
                      <div className="mono" style={{ fontSize: "0.73rem", color: "var(--text-muted)" }}>
                        v{inst.current_version} | topic={inst.topic_key} | polarity={inst.polarity}
                      </div>
                    </td>
                    <td>
                      <StatusBadge label={inst.category} tone="violet" />
                      <div className="mono" style={{ fontSize: "0.75rem", marginTop: "4px" }}>
                        rank {inst.effective_rank}
                      </div>
                    </td>
                    <td>
                      <StatusBadge label={inst.status} tone={toneForStatus(inst.status)} />
                    </td>
                    <td>
                      <StatusBadge
                        label={inst.supplied_to_model ? "SUPPLIED_TO_MODEL" : "STORED_ONLY_NOT_SUPPLIED"}
                        tone={inst.supplied_to_model ? "teal" : "muted"}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {!inst.user_approved ? (
                          <button type="button" className="btn btn-teal" onClick={() => onApprove(inst.id)}>
                            Approve
                          </button>
                        ) : null}
                        <button type="button" className="btn" onClick={() => onInspectVersions(inst.id)}>
                          Versions
                        </button>
                        {inst.status !== "DISABLED" ? (
                          <button type="button" className="btn btn-coral" onClick={() => setPendingDisable(inst)}>
                            Disable
                          </button>
                        ) : (
                          <button type="button" className="btn" onClick={() => onRestore(inst.id, 1)}>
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
          <div style={{ marginTop: "16px", paddingTop: "14px", borderTop: "1px solid var(--border-subtle)" }}>
            <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>Immutable Version History</h3>
            <div className="timeline-list">
              {selectedVersions.map((v) => (
                <div key={v.id} className="timeline-node">
                  <span className="timeline-dot" style={{ background: "var(--accent-violet)" }} aria-hidden="true" />
                  <div className="mono" style={{ fontSize: "0.78rem" }}>
                    v{v.version_number} [{v.status}] — {v.change_note}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                    {v.created_at}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </EvidenceCard>

      <ConfirmationDialog
        open={pendingDisable !== null}
        title="Confirm Disable Instruction"
        description={
          pendingDisable
            ? `Disabling '${pendingDisable.title}' preserves its immutable version history so it can be restored later.`
            : ""
        }
        confirmLabel="Disable Instruction"
        busy={busy}
        onCancel={() => setPendingDisable(null)}
        onConfirm={async () => {
          if (pendingDisable) {
            await onDisable(pendingDisable.id);
            setPendingDisable(null);
          }
        }}
      />
    </div>
  );
}

import { useState, type FormEvent } from "react";
import {
  ConfirmationDialog,
  EmptyState,
  ModuleMasthead,
  StatusBadge,
  toneForStatus,
} from "../components/StudioUi";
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
  selectedVersions,
  onCreate,
  onApprove,
  onDisable,
  onRestore,
  onResolveConflict,
  onInspectVersions,
  busy,
}: {
  mode: DatasetMode;
  instructions: Instruction[];
  conflicts: InstructionConflict[];
  resolution: InstructionResolution | null;
  selectedVersions: InstructionVersion[];
  onCreate: (payload: Record<string, unknown>) => Promise<void>;
  onApprove: (id: string) => Promise<void>;
  onDisable: (id: string) => Promise<void>;
  onRestore: (id: string, versionNumber: number) => Promise<void>;
  onResolveConflict: (conflictId: string, winningId: string) => Promise<void>;
  onInspectVersions: (id: string) => Promise<void>;
  busy: boolean;
}) {
  const [title, setTitle] = useState("Require Verified Evidence Before Success");
  const [content, setContent] = useState("Always reference passing automated tests before reporting completion.");
  const [category, setCategory] = useState("PROJECT");
  const [scope, setScope] = useState("workspace");
  const [priority, setPriority] = useState(60);
  const [reason, setReason] = useState("Prevent unverified completion promises");
  const [userApproved, setUserApproved] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [pendingDisable, setPendingDisable] = useState<Instruction | null>(null);

  const openConflicts = conflicts.filter((c) => c.resolution_status === "OPEN");
  const filteredInstructions = instructions.filter(
    (inst) =>
      inst.title.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      inst.category.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      inst.content.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onCreate({
      title,
      content,
      category,
      scope,
      priority,
      source: "user",
      reason,
      user_approved: userApproved,
      dataset_mode: mode,
    });
  }

  const tierColors = ["coral", "tangerine", "marigold", "lime", "teal", "muted"] as const;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag="MODULE C // PERSISTENT INSTRUCTION VAULT"
        accentTone="marigold"
        title="Deterministic Precedence"
        emphasis="& Honest Memory."
        subtitle="Immutable SQLite rule versions, strict equal-priority tie halts, and verified tracking of stored rules vs instructions actually supplied to models."
        actions={
          <StatusBadge
            label={resolution?.has_blocking_conflicts ? "BLOCKING CONFLICTS" : "PRECEDENCE RESOLVED"}
            tone={resolution?.has_blocking_conflicts ? "coral" : "teal"}
          />
        }
      />

      {/* Asymmetric Architecture: Stacked Precedence Hierarchy Left, Authoring Workbench Right */}
      <div className="kss-asymmetric-60-40">
        <section className="kss-slab">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
            <h2 style={{ fontSize: "1.22rem" }}>Deterministic Precedence &amp; Delivery State</h2>
            <span className="mono" style={{ fontSize: "0.76rem", fontWeight: 700 }}>
              {resolution?.summary ?? "Resolving workspace precedence..."}
            </span>
          </div>

          <div style={{ display: "grid", gap: "8px", marginBottom: "16px" }}>
            {(resolution?.precedence_order ?? ["SECURITY", "TASK", "PROJECT", "SESSION", "GLOBAL", "PREFERENCE"]).map(
              (tier, idx) => (
                <div
                  key={tier}
                  style={{
                    width: `${100 - idx * 6}%`,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 14px",
                    borderRadius: "10px",
                    border: "1.5px solid var(--kss-border)",
                    background: "var(--kss-surface-muted)",
                  }}
                >
                  <span className="mono" style={{ fontWeight: 800, fontSize: "0.8rem" }}>
                    TIER 0{idx + 1} // {tier}
                  </span>
                  <StatusBadge label={`Rank Priority #${idx + 1}`} tone={tierColors[idx] ?? "muted"} />
                </div>
              )
            )}
          </div>

          <div className="kss-slab tint-teal flat" style={{ padding: "14px 16px", marginBottom: "12px" }}>
            <div className="mono" style={{ fontWeight: 800, fontSize: "0.78rem", marginBottom: "4px" }}>
              HONEST MEMORY GUARANTEE (STORED VS SUPPLIED)
            </div>
            <p style={{ margin: "0 0 8px", fontSize: "0.84rem" }}>
              Saving a rule in SQLite assigns <span className="mono">STORED_ONLY_NOT_SUPPLIED</span>. Only rules verified inside an active model prompt earn <span className="mono">SUPPLIED_TO_MODEL</span>.
            </p>
            <div className="mono" style={{ fontSize: "0.84rem", fontWeight: 800 }}>
              Stored Active: {resolution?.stored_count ?? 0} | Actually Supplied to Model: {resolution?.supplied_to_model_count ?? 0}
            </div>
          </div>

          {resolution && resolution.overridden_instructions.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "var(--kss-ink-soft)" }}>
              {resolution.overridden_instructions.map((ov) => (
                <li key={`${ov.overridden_id}-${ov.overridden_by_id}`}>{ov.reason}</li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="kss-slab tint-marigold flat" style={{ background: "var(--kss-paper)" }}>
          <h2 style={{ fontSize: "1.2rem", marginBottom: "4px" }}>Register Persistent Instruction</h2>
          <p style={{ margin: "0 0 12px", fontSize: "0.83rem", color: "var(--kss-ink-soft)" }}>
            Approved instructions remain immutable through monotonically increasing version snapshots.
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div>
              <label className="field-label" htmlFor="vault-title">Instruction Title</label>
              <input id="vault-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div className="kss-two-col">
              <div>
                <label className="field-label" htmlFor="vault-cat">Category</label>
                <select id="vault-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="SECURITY">SECURITY</option>
                  <option value="TASK">TASK</option>
                  <option value="PROJECT">PROJECT</option>
                  <option value="SESSION">SESSION</option>
                  <option value="GLOBAL">GLOBAL</option>
                  <option value="PREFERENCE">PREFERENCE</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="vault-prio">Priority (1-99)</label>
                <input id="vault-prio" type="number" min={1} max={99} className="input mono" value={priority} onChange={(e) => setPriority(Number(e.target.value))} />
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="vault-content">Instruction Directive</label>
              <textarea id="vault-content" className="textarea" rows={2} value={content} onChange={(e) => setContent(e.target.value)} required />
            </div>

            <div className="kss-two-col">
              <div>
                <label className="field-label" htmlFor="vault-scope">Scope</label>
                <input id="vault-scope" className="input" value={scope} onChange={(e) => setScope(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="vault-reason">Source / Reason</label>
                <input id="vault-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem", fontWeight: 600 }}>
              <input type="checkbox" checked={userApproved} onChange={(e) => setUserApproved(e.target.checked)} />
              User Approved Immediately
            </label>

            <button type="submit" className="kss-btn kss-btn-marigold" disabled={busy}>
              Save Instruction ({mode})
            </button>
          </form>
        </section>
      </div>

      {/* Equal-Priority Conflict Duel Arena */}
      {openConflicts.length > 0 ? (
        <section className="kss-slab tint-coral">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ fontSize: "1.22rem" }}>Open Equal-Priority Conflicts ({openConflicts.length})</h2>
              <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
                Automatic silent resolution is blocked—explicit human selection required.
              </p>
            </div>
            <StatusBadge label="ACTION REQUIRED" tone="coral" />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {openConflicts.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: "14px",
                  borderRadius: "14px",
                  border: "2px solid var(--kss-border)",
                  background: "var(--kss-paper)",
                }}
              >
                <div style={{ fontSize: "0.88rem", fontWeight: 600, marginBottom: "10px" }}>{c.conflict_reason}</div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button type="button" className="kss-btn kss-btn-teal" disabled={busy} onClick={() => onResolveConflict(c.id, c.instruction_a_id)}>
                    Choose Instruction A
                  </button>
                  <button type="button" className="kss-btn kss-btn-teal" disabled={busy} onClick={() => onResolveConflict(c.id, c.instruction_b_id)}>
                    Choose Instruction B
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Ledger + Interactive Immutable Version History */}
      <section className="kss-slab">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "14px", flexWrap: "wrap" }}>
          <h2 style={{ fontSize: "1.22rem" }}>
            Instruction Ledger ({filteredInstructions.length}/{instructions.length})
          </h2>
          <input
            className="input"
            style={{ width: "240px", minHeight: "34px" }}
            placeholder="Filter title or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Filter instructions"
          />
        </div>

        {filteredInstructions.length === 0 ? (
          <EmptyState title="No instructions match this filter" description="Create a rule above or clear your search filter." />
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
                      <div style={{ fontSize: "0.82rem", color: "var(--kss-ink-soft)" }}>{inst.content}</div>
                      <div className="mono" style={{ fontSize: "0.72rem", color: "var(--kss-ink-muted)", marginTop: "2px" }}>
                        v{inst.current_version} | topic={inst.topic_key} | polarity={inst.polarity}
                      </div>
                    </td>
                    <td>
                      <StatusBadge label={inst.category} tone="tangerine" />
                      <div className="mono" style={{ fontSize: "0.74rem", marginTop: "4px" }}>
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
                          <button type="button" className="kss-btn kss-btn-teal" onClick={() => onApprove(inst.id)}>
                            Approve
                          </button>
                        ) : null}
                        <button type="button" className="kss-btn" onClick={() => onInspectVersions(inst.id)}>
                          Versions
                        </button>
                        {inst.status !== "DISABLED" ? (
                          <button type="button" className="kss-btn kss-btn-coral" onClick={() => setPendingDisable(inst)}>
                            Disable
                          </button>
                        ) : (
                          <button type="button" className="kss-btn kss-btn-marigold" onClick={() => onRestore(inst.id, 1)}>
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
          <div style={{ marginTop: "18px", paddingTop: "16px", borderTop: "2px solid var(--kss-border)" }}>
            <h3 style={{ fontSize: "1.02rem", marginBottom: "10px" }}>Immutable Version History</h3>
            <div className="waterfall-track">
              {selectedVersions.map((v) => (
                <div key={v.id} className="waterfall-step">
                  <span className="waterfall-dot" style={{ background: "var(--kss-marigold)" }} aria-hidden="true" />
                  <div className="mono" style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                    v{v.version_number} [{v.status}] — {v.change_note}
                  </div>
                  <div className="mono" style={{ fontSize: "0.73rem", color: "var(--kss-ink-soft)" }}>
                    {v.created_at}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <ConfirmationDialog
        open={Boolean(pendingDisable)}
        title={`Disable "${pendingDisable?.title ?? ""}"?`}
        description="Version history remains immutable in SQLite so you can restore previous versions anytime."
        confirmLabel="Disable Instruction"
        busy={busy}
        onCancel={() => setPendingDisable(null)}
        onConfirm={() => {
          if (pendingDisable) {
            void onDisable(pendingDisable.id);
            setPendingDisable(null);
          }
        }}
      />
    </div>
  );
}

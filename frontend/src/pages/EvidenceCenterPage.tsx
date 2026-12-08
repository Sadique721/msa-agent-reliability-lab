import { useState } from "react";
import {
  ConfirmationDialog,
  EmptyState,
  EvidenceCard,
  PageHeader,
  StatusBadge,
  TrustTierBadge,
} from "../components/ObservatoryUi";
import { labApi } from "../services/api";
import type { AuditEvent, DatasetMode } from "../types/api";

export function EvidenceCenterPage({
  mode,
  auditEvents,
  onPurge,
  busy,
}: {
  mode: DatasetMode;
  auditEvents: AuditEvent[];
  onPurge: (confirmPhrase: string) => Promise<void>;
  busy: boolean;
}) {
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [purgeOpen, setPurgeOpen] = useState(false);

  const filteredEvents = auditEvents.filter((ev) => {
    const matchesModule = moduleFilter === "ALL" || ev.module === moduleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ev.action.toLowerCase().includes(q) ||
      ev.actor.toLowerCase().includes(q) ||
      ev.details_json.toLowerCase().includes(q);
    return matchesModule && matchesSearch;
  });

  const modules = ["ALL", ...Array.from(new Set(auditEvents.map((e) => e.module)))];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHeader
        section="Evidence Center"
        title={`Module E — Evidence & Audit Center (${mode})`}
        subtitle="Secret-scrubbed JSON, Markdown, and CSV evidence export with immutable provenance and explicit confirmation gates."
        actions={<TrustTierBadge tier={mode === "DEMO" ? "DEMO_ONLY" : "VERIFIED"} />}
      />

      <EvidenceCard
        title="Trust Verification Semantics"
        subtitle="Every exported artifact clearly labels provenance and never hides unverified or demo states."
      >
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "18px" }}>
          <TrustTierBadge tier="VERIFIED" />
          <TrustTierBadge tier="NOT_VERIFIED" />
          <TrustTierBadge tier="FAILED" />
          <TrustTierBadge tier="NOT_RUN" />
          <TrustTierBadge tier="DEMO_ONLY" />
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "18px" }}>
          <a className="btn btn-prism" href={labApi.exportUrl("json", mode)} download>
            Download JSON Evidence Bundle
          </a>
          <a className="btn btn-teal" href={labApi.exportUrl("markdown", mode)} download>
            Download Markdown Audit Report
          </a>
          <a className="btn" href={labApi.exportUrl("csv", mode)} download>
            Download CSV Metrics Table
          </a>
        </div>

        <div
          style={{
            padding: "14px",
            borderRadius: "10px",
            border: "1px solid rgba(255, 122, 144, 0.38)",
            background: "var(--accent-coral-dim)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <h3 style={{ fontSize: "0.95rem", color: "var(--accent-coral)", marginBottom: "4px" }}>
              Controlled Dataset Purge ({mode} Only)
            </h3>
            <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              Requires explicit modal confirmation phrase <code className="mono">CONFIRM_DELETE_DATASET</code>. Never
              affects the opposite mode.
            </div>
          </div>
          <button type="button" className="btn btn-coral" disabled={busy} onClick={() => setPurgeOpen(true)}>
            Purge {mode} Records...
          </button>
        </div>
      </EvidenceCard>

      <EvidenceCard
        title={`Audit Event Ledger (${filteredEvents.length}/${auditEvents.length})`}
        actions={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <select
              className="select"
              style={{ width: "180px", minHeight: "34px" }}
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              aria-label="Filter audit events by module"
            >
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              className="input"
              style={{ width: "220px", minHeight: "34px" }}
              placeholder="Search actor or action..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search audit events"
            />
          </div>
        }
      >
        {filteredEvents.length === 0 ? (
          <EmptyState
            title="No audit events match this filter"
            description="Every instruction change, feasibility check, loop halt, and evaluation run logs an immutable audit event."
          />
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <StatusBadge label={ev.module} tone="violet" />
                    </td>
                    <td className="mono">{ev.action}</td>
                    <td>{ev.actor}</td>
                    <td className="mono" style={{ fontSize: "0.75rem" }}>
                      {ev.details_json}
                    </td>
                    <td className="mono" style={{ fontSize: "0.74rem" }}>
                      {ev.created_at}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </EvidenceCard>

      <ConfirmationDialog
        open={purgeOpen}
        title={`Purge All ${mode} Records?`}
        description={`This deletes instructions, feasibility assessments, execution runs, evaluations, and audit history tagged with ${mode}. Records in the other dataset mode remain untouched.`}
        requiredPhrase="CONFIRM_DELETE_DATASET"
        confirmLabel={`Confirm Purge ${mode}`}
        busy={busy}
        onCancel={() => setPurgeOpen(false)}
        onConfirm={async (phrase) => {
          await onPurge(phrase);
          setPurgeOpen(false);
        }}
      />
    </div>
  );
}

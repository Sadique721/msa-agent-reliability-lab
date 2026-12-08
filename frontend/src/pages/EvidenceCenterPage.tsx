import { useState } from "react";
import { EmptyState, SectionCard, StatusBadge } from "../components/StitchUi";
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
  const [confirmPhrase, setConfirmPhrase] = useState("");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionCard
        title={`Module E — Evidence & Audit Center (${mode})`}
        subtitle="All exports automatically scrub secret keys, bearer tokens, and passwords before download."
      >
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "18px" }}>
          <a className="btn btn-primary" href={labApi.exportUrl("json", mode)} download>
            Download JSON Evidence Bundle
          </a>
          <a className="btn btn-primary" href={labApi.exportUrl("markdown", mode)} download>
            Download Markdown Audit Report
          </a>
          <a className="btn btn-primary" href={labApi.exportUrl("csv", mode)} download>
            Download CSV Metrics Table
          </a>
        </div>

        <div
          style={{
            padding: "14px",
            borderRadius: "10px",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            background: "rgba(239, 68, 68, 0.08)",
          }}
        >
          <h4 style={{ fontSize: "0.95rem", color: "#fca5a5", marginBottom: "6px" }}>
            Controlled Dataset Purge ({mode} Only)
          </h4>
          <p style={{ margin: "0 0 10px", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            Requires explicit confirmation phrase <code className="mono">CONFIRM_DELETE_DATASET</code>. Deleting{" "}
            <strong>{mode}</strong> never touches the other dataset mode.
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <input
              className="input"
              style={{ maxWidth: "280px" }}
              placeholder="Type CONFIRM_DELETE_DATASET"
              value={confirmPhrase}
              onChange={(e) => setConfirmPhrase(e.target.value)}
              aria-label="Confirm Purge Phrase"
            />
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy || confirmPhrase !== "CONFIRM_DELETE_DATASET"}
              onClick={async () => {
                await onPurge(confirmPhrase);
                setConfirmPhrase("");
              }}
            >
              Purge {mode} Records
            </button>
          </div>
        </div>
      </SectionCard>

      <SectionCard title={`Audit Event Ledger (${auditEvents.length})`}>
        {auditEvents.length === 0 ? (
          <EmptyState
            title="No audit events yet"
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
                {auditEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <StatusBadge label={ev.module} tone="info" />
                    </td>
                    <td className="mono">{ev.action}</td>
                    <td>{ev.actor}</td>
                    <td className="mono" style={{ fontSize: "0.76rem" }}>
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
      </SectionCard>
    </div>
  );
}

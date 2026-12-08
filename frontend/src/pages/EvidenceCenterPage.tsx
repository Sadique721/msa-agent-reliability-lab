import { useState } from "react";
import { Download, ShieldCheck, Trash2 } from "lucide-react";
import {
  ConfirmationDialog,
  EmptyState,
  ModuleMasthead,
  StatusBadge,
  TrustTierBadge,
} from "../components/StudioUi";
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
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [searchText, setSearchText] = useState("");
  const [purgeDialogOpen, setPurgeDialogOpen] = useState(false);

  const filteredEvents = auditEvents.filter((ev) => {
    const matchMod = moduleFilter === "ALL" || ev.module === moduleFilter;
    const q = searchText.trim().toLowerCase();
    const matchQ =
      !q ||
      ev.action.toLowerCase().includes(q) ||
      ev.actor.toLowerCase().includes(q) ||
      ev.details_json.toLowerCase().includes(q);
    return matchMod && matchQ;
  });

  const uniqueModules = Array.from(new Set(auditEvents.map((e) => e.module)));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <ModuleMasthead
        moduleTag={`MODULE E // PROVENANCE VAULT (${mode})`}
        accentTone="pink"
        title="Scrubbed Evidence"
        emphasis="& Audit Exports."
        subtitle="Cryptographically clean artifact provenance with automatic Bearer/API key secret redaction and explicit phrase-gated purge protection."
        actions={mode === "DEMO" ? <TrustTierBadge tier="DEMO ONLY" /> : <TrustTierBadge tier="VERIFIED" />}
      />

      {/* Three Tactile Export Bundle Plates */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
        <a
          className="kss-slab tint-tangerine"
          href={labApi.exportUrl("json", mode)}
          download={`evidence_${mode.toLowerCase()}.json`}
          style={{ textDecoration: "none", color: "var(--kss-ink)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "136px" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="mono" style={{ fontWeight: 800, fontSize: "0.75rem" }}>FORMAT // JSON</span>
            <Download size={17} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.16rem", fontWeight: 800, margin: "8px 0" }}>
            Download JSON Evidence Bundle
          </div>
          <div className="mono" style={{ fontSize: "0.74rem", color: "var(--kss-ink-soft)" }}>
            Full machine-parseable trace + rule provenance
          </div>
        </a>

        <a
          className="kss-slab tint-teal"
          href={labApi.exportUrl("markdown", mode)}
          download={`audit_report_${mode.toLowerCase()}.md`}
          style={{ textDecoration: "none", color: "var(--kss-ink)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "136px" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="mono" style={{ fontWeight: 800, fontSize: "0.75rem" }}>FORMAT // MARKDOWN</span>
            <Download size={17} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.16rem", fontWeight: 800, margin: "8px 0" }}>
            Download Markdown Audit Report
          </div>
          <div className="mono" style={{ fontSize: "0.74rem", color: "var(--kss-ink-soft)" }}>
            Executive review dossier for Git/PR attachment
          </div>
        </a>

        <a
          className="kss-slab tint-marigold"
          href={labApi.exportUrl("csv", mode)}
          download={`reliability_metrics_${mode.toLowerCase()}.csv`}
          style={{ textDecoration: "none", color: "var(--kss-ink)", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "136px" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="mono" style={{ fontWeight: 800, fontSize: "0.75rem" }}>FORMAT // CSV</span>
            <Download size={17} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.16rem", fontWeight: 800, margin: "8px 0" }}>
            Download CSV Metrics Table
          </div>
          <div className="mono" style={{ fontSize: "0.74rem", color: "var(--kss-ink-soft)" }}>
            Deterministic spreadsheet export without secret leakage
          </div>
        </a>
      </section>

      {/* Semantics Key + Controlled Purge Guard */}
      <div className="kss-two-col">
        <section className="kss-slab flat">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <ShieldCheck size={18} />
            <h2 style={{ fontSize: "1.12rem" }}>Trust Verification Semantics</h2>
          </div>
          <p style={{ margin: "0 0 12px", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
            Every exported artifact explicitly distinguishes deterministic proofs from unexecuted optional LLM signals and isolated demo records.
          </p>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <TrustTierBadge tier="VERIFIED" />
            <TrustTierBadge tier="NOT VERIFIED" />
            <TrustTierBadge tier="FAILED" />
            <TrustTierBadge tier="NOT RUN" />
            <TrustTierBadge tier="DEMO ONLY" />
          </div>
        </section>

        <section className="kss-slab tint-coral flat" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontSize: "1.12rem" }}>Controlled Dataset Purge ({mode} Only)</h2>
            <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
              Requires explicit modal phrase <span className="mono">CONFIRM_DELETE_DATASET</span>. Never alters the opposite workspace mode.
            </p>
          </div>
          <button type="button" className="kss-btn kss-btn-coral" disabled={busy} onClick={() => setPurgeDialogOpen(true)}>
            <Trash2 size={15} />
            Purge {mode} Records...
          </button>
        </section>
      </div>

      {/* Audit Event Ledger */}
      <section className="kss-slab">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
          <h2 style={{ fontSize: "1.2rem" }}>
            Audit Event Ledger ({filteredEvents.length}/{auditEvents.length})
          </h2>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <select
              className="select"
              style={{ width: "180px", minHeight: "34px" }}
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              aria-label="Filter by module"
            >
              <option value="ALL">ALL</option>
              {uniqueModules.map((mod) => (
                <option key={mod} value={mod}>{mod}</option>
              ))}
            </select>
            <input
              className="input"
              style={{ width: "220px", minHeight: "34px" }}
              placeholder="Search actor or action..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Filter audit events"
            />
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <EmptyState
            title="No audit events match this filter"
            description="Perform actions in any module or clear the filter controls above."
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
                {filteredEvents.slice(0, 60).map((ev) => (
                  <tr key={ev.id}>
                    <td><StatusBadge label={ev.module} tone="pink" /></td>
                    <td className="mono" style={{ fontSize: "0.78rem" }}>{ev.action}</td>
                    <td>{ev.actor}</td>
                    <td className="mono" style={{ fontSize: "0.74rem", color: "var(--kss-ink-soft)" }}>{ev.details_json}</td>
                    <td className="mono" style={{ fontSize: "0.74rem" }}>{ev.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmationDialog
        open={purgeDialogOpen}
        title={`Purge All ${mode} Records?`}
        description={`This deletes instructions, feasibility assessments, execution runs, evaluations, and audit history tagged with ${mode}. Records in the other dataset mode remain untouched.`}
        requiredPhrase="CONFIRM_DELETE_DATASET"
        confirmLabel={`Confirm Purge ${mode}`}
        busy={busy}
        onCancel={() => setPurgeDialogOpen(false)}
        onConfirm={(phrase) => {
          setPurgeDialogOpen(false);
          void onPurge(phrase);
        }}
      />
    </div>
  );
}

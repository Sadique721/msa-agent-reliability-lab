import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { SignalNetworkStage } from "../components/SignalNetworkStage";
import { buildSignalNodes } from "../components/signalNodes";
import {
  BenchmarkRingChart,
  EmptyState,
  SignalBarGauge,
  StatusBadge,
  toneForStatus,
} from "../components/StudioUi";
import type { DatasetMode, HealthStatus, NavTab, OverviewMetrics } from "../types/api";

export function OverviewPage({
  mode,
  overview,
  health,
  onNavigate,
  onSeedDemo,
  busy,
}: {
  mode: DatasetMode;
  overview: OverviewMetrics | null;
  health: HealthStatus | null;
  onNavigate: (tab: NavTab) => void;
  onSeedDemo: () => void;
  busy: boolean;
}) {
  const [selectedNode, setSelectedNode] = useState(0);

  const signalNodes = useMemo(() => buildSignalNodes(overview, mode), [overview, mode]);
  const activeNodeSpec = signalNodes[selectedNode] ?? signalNodes[0];

  const isEmptyWorkspace =
    overview !== null &&
    overview.total_evaluation_runs === 0 &&
    overview.total_feasibility_assessments === 0 &&
    overview.total_execution_runs === 0 &&
    overview.total_instructions === 0;

  const decisionEntries = Object.entries(overview?.feasibility_decisions ?? {});
  const totalDecisions = Math.max(
    1,
    decisionEntries.reduce((acc, [, c]) => acc + c, 0)
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Interactive Large-Scale 3D Signal Network Stage */}
      <section className="kss-hero-stage" aria-label="Interactive AI Reliability Signal Network Stage">
        <div className="kss-hero-copy">
          <div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
              <StatusBadge label="MSA AGENT RELIABILITY LAB" tone="marigold" />
              <StatusBadge label={`${mode} WORKSPACE`} tone={mode === "DEMO" ? "tangerine" : "teal"} />
              <StatusBadge label={health?.status?.toUpperCase() ?? "CHECKING"} tone="lime" />
            </div>

            <h1>
              Don't Trust AI Promises.{" "}
              <span style={{ color: "var(--kss-tangerine)" }}>Measure</span>{" "}
              <span className="kss-serif-em" style={{ color: "var(--kss-lime)" }}>
                Signal Behaviour.
              </span>
            </h1>

            <p style={{ margin: "14px 0 0", color: "#e8dce7", fontSize: "0.97rem", lineHeight: 1.55, maxWidth: "48ch" }}>
              Explore the spatial telemetry topology uniting Feasibility Intelligence, Loop Guardrails, Immutable Vault Policies, 12-Category Evaluation Benchmarks, and Scrubbed Evidence Exports.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "18px" }}>
              {signalNodes.map((node, idx) => {
                const isSelected = selectedNode === idx;
                return (
                  <button
                    key={node.id}
                    type="button"
                    className={`kss-btn ${isSelected ? "kss-btn-lime" : ""}`}
                    style={{
                      minHeight: "34px",
                      padding: "6px 11px",
                      fontSize: "0.78rem",
                      background: isSelected ? "var(--kss-lime)" : "rgba(255, 247, 236, 0.1)",
                      color: isSelected ? "#211a24" : "#fff7ec",
                      borderColor: isSelected ? "#d9f65b" : "rgba(255, 247, 236, 0.28)",
                      boxShadow: "none",
                    }}
                    onClick={() => setSelectedNode(idx)}
                  >
                    {node.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="kss-btn kss-btn-tangerine"
              onClick={() => onNavigate("evaluations")}
            >
              Open Evaluation Studio
              <ArrowUpRight size={16} />
            </button>
            <button
              type="button"
              className="kss-btn"
              style={{ background: "rgba(255, 247, 236, 0.12)", color: "#fff7ec", borderColor: "rgba(255, 247, 236, 0.35)", boxShadow: "none" }}
              onClick={() => onNavigate(activeNodeSpec.id)}
            >
              Inspect {activeNodeSpec.shortLabel}
            </button>
          </div>
        </div>

        <div className="kss-stage-canvas-box">
          <SignalNetworkStage
            nodesSpec={signalNodes}
            selectedIndex={selectedNode}
            onSelectIndex={setSelectedNode}
          />
          <div className="kss-stage-hud">
            <div className="mono" style={{ color: "var(--kss-lime)", fontWeight: 700, fontSize: "0.72rem", marginBottom: "4px" }}>
              NODE TELEMETRY // {activeNodeSpec.title.toUpperCase()}
            </div>
            <div style={{ fontSize: "0.82rem", color: "#fff7ec" }}>{activeNodeSpec.statusDetail}</div>
          </div>
        </div>
      </section>

      {/* 5-Module Color-Signature Portal Strip */}
      <section className="kss-portal-deck" aria-label="Five Reliability Module Portals">
        <button
          type="button"
          className="kss-slab tint-tangerine"
          style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "148px" }}
          onClick={() => onNavigate("feasibility")}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>MODULE A // FEASIBILITY</span>
            <ArrowUpRight size={15} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "2.1rem", fontWeight: 800, margin: "8px 0 4px" }}>
            {overview?.total_feasibility_assessments ?? 0}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--kss-ink-soft)" }}>
            Constraint-gated requirement checks
          </div>
        </button>

        <button
          type="button"
          className="kss-slab tint-coral"
          style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "148px" }}
          onClick={() => onNavigate("loops")}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>MODULE B // LOOP GUARD</span>
            <ArrowUpRight size={15} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "2.1rem", fontWeight: 800, margin: "8px 0 4px" }}>
            {overview?.detected_loops ?? 0}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--kss-ink-soft)" }}>
            Halted loops • {overview?.unverified_completion_claims ?? 0} unverified claims
          </div>
        </button>

        <button
          type="button"
          className="kss-slab tint-marigold"
          style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "148px" }}
          onClick={() => onNavigate("vault")}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>MODULE C // VAULT</span>
            <ArrowUpRight size={15} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "2.1rem", fontWeight: 800, margin: "8px 0 4px" }}>
            {overview?.instruction_adherence_rate === null || overview?.instruction_adherence_rate === undefined
              ? `${overview?.active_instructions ?? 0} Rules`
              : `${Math.round(overview.instruction_adherence_rate * 100)}%`}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--kss-ink-soft)" }}>
            {overview?.supplied_to_model_instructions ?? 0} supplied • {overview?.open_instruction_conflicts ?? 0} conflicts
          </div>
        </button>

        <button
          type="button"
          className="kss-slab tint-lime"
          style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "148px" }}
          onClick={() => onNavigate("evaluations")}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>MODULE D // PASSED TESTS</span>
            <ArrowUpRight size={15} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "2.1rem", fontWeight: 800, margin: "8px 0 4px" }}>
            {overview?.passed_tests ?? 0}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--kss-ink-soft)" }}>
            {overview?.total_evaluation_runs ?? 0} suite run(s) • Failed: {overview?.failed_tests ?? 0}
          </div>
        </button>

        <button
          type="button"
          className="kss-slab tint-teal"
          style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "148px" }}
          onClick={() => onNavigate("evidence")}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>MODULE E // SYSTEM HEALTH</span>
            <ArrowUpRight size={15} />
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 800, margin: "8px 0 4px" }}>
            {overview?.system_health?.toUpperCase() ?? "HEALTHY"}
          </div>
          <div className="mono" style={{ fontSize: "0.74rem", color: "var(--kss-ink-soft)" }}>
            {overview?.active_model ?? "deterministic-engine"}
          </div>
        </button>
      </section>

      {/* Honest REAL Empty State vs Populated Asymmetric Editorial Data Spread */}
      {isEmptyWorkspace ? (
        <section className="kss-slab">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
            <div>
              <h2 style={{ fontSize: "1.4rem" }}>
                {mode === "DEMO" ? "Demo Evaluation Workspace Ready" : "Real Evaluation Workspace Standing By"}
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "var(--kss-ink-soft)" }}>
                Displayed counters come strictly from persisted SQLite tables—zero synthetic data is ever invented in {mode} mode.
              </p>
            </div>
            <StatusBadge label={`STRICT ${mode} ISOLATION`} tone={mode === "DEMO" ? "marigold" : "teal"} />
          </div>

          <EmptyState
            title="No reliability records recorded yet"
            description="Run a deterministic Feasibility assessment, evaluate a Loop trace, store an Instruction rule, run the 12-Category Evaluation Suite—or switch to DEMO mode for isolated sample exploration."
            action={
              <>
                <button
                  type="button"
                  className="kss-btn kss-btn-lime"
                  onClick={() => onNavigate("evaluations")}
                >
                  Run 12-Category Evaluation
                </button>
                <button
                  type="button"
                  className="kss-btn kss-btn-tangerine"
                  onClick={() => onNavigate("feasibility")}
                >
                  Open Feasibility Lab
                </button>
                <button
                  type="button"
                  className="kss-btn"
                  disabled={busy}
                  onClick={onSeedDemo}
                >
                  Seed Built-In Demo Dataset
                </button>
              </>
            }
          />
        </section>
      ) : (
        <section className="kss-asymmetric-60-40">
          <div className="kss-slab">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
              <div>
                <h2 style={{ fontSize: "1.35rem" }}>Test &amp; Loop Telemetry Distribution</h2>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "var(--kss-ink-soft)" }}>
                  Calculated live from {mode} database records ({health?.applied_migrations_count ?? 2} WAL migrations active).
                </p>
              </div>
              <StatusBadge label="LIVE SQLITE" tone="teal" />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <BenchmarkRingChart
                passed={overview?.passed_tests ?? 0}
                failed={overview?.failed_tests ?? 0}
                label="Deterministic Benchmark Health"
              />
            </div>

            <SignalBarGauge
              label="Monitored Runs Halted by Loop Guard"
              value={overview?.detected_loops ?? 0}
              max={Math.max(1, overview?.total_execution_runs ?? 1)}
              color="var(--kss-coral)"
            />
            <SignalBarGauge
              label="Instructions Verified as Supplied to Model"
              value={overview?.supplied_to_model_instructions ?? 0}
              max={Math.max(1, overview?.total_instructions ?? 1)}
              color="var(--kss-tangerine)"
            />
          </div>

          <div className="kss-slab tint-marigold flat" style={{ background: "var(--kss-paper)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
              <div>
                <h2 style={{ fontSize: "1.3rem" }}>Feasibility Decisions Breakdown</h2>
                <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--kss-ink-soft)" }}>
                  Total assessments in {mode}: {overview?.total_feasibility_assessments ?? 0}
                </p>
              </div>
              <button type="button" className="kss-btn" onClick={() => onNavigate("feasibility")}>
                Assess Idea
              </button>
            </div>

            {decisionEntries.length === 0 ? (
              <EmptyState
                title="No feasibility runs yet"
                description="Use Feasibility Lab to probe impossible, constrained, unclear, or valid ideas."
              />
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    height: "20px",
                    borderRadius: "9999px",
                    border: "2px solid var(--kss-border)",
                    overflow: "hidden",
                    marginBottom: "14px",
                  }}
                  aria-label="Proportional Feasibility Verdict Distribution"
                >
                  {decisionEntries.map(([decision, count]) => {
                    const tone = toneForStatus(decision);
                    const bg =
                      tone === "coral"
                        ? "var(--kss-coral)"
                        : tone === "teal"
                          ? "var(--kss-teal)"
                          : "var(--kss-marigold)";
                    return (
                      <div
                        key={`bar-${decision}`}
                        style={{
                          width: `${(count / totalDecisions) * 100}%`,
                          background: bg,
                          borderRight: "1px solid var(--kss-border)",
                        }}
                        title={`${decision}: ${count}`}
                      />
                    );
                  })}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {decisionEntries.map(([decision, count]) => (
                    <div
                      key={decision}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px",
                        padding: "9px 12px",
                        borderRadius: "12px",
                        background: "var(--kss-surface-muted)",
                        border: "1.5px solid var(--kss-border)",
                      }}
                    >
                      <StatusBadge label={decision} tone={toneForStatus(decision)} />
                      <span className="mono" style={{ fontWeight: 800, fontSize: "1rem" }}>
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

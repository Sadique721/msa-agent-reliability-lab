import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Archive,
  CheckCircle2,
  FlaskConical,
  History,
  LayoutDashboard,
  Lock,
  Settings as SettingsIcon,
} from "lucide-react";
import { StatusBadge } from "./components/StitchUi";
import { EvaluationStudioPage } from "./pages/EvaluationStudioPage";
import { EvidenceCenterPage } from "./pages/EvidenceCenterPage";
import { ExecutionHistoryPage } from "./pages/ExecutionHistoryPage";
import { FeasibilityPage } from "./pages/FeasibilityPage";
import { InstructionVaultPage } from "./pages/InstructionVaultPage";
import { LoopMonitorPage } from "./pages/LoopMonitorPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { labApi } from "./services/api";
import type {
  AuditEvent,
  DatasetMode,
  EvaluationRun,
  EvaluationScenario,
  ExecutionRun,
  FeasibilityAssessment,
  HealthStatus,
  Instruction,
  InstructionConflict,
  InstructionResolution,
  InstructionVersion,
  NavTab,
  OverviewMetrics,
  ProviderStatusResponse,
} from "./types/api";

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "feasibility", label: "Feasibility Lab", icon: FlaskConical },
  { id: "loops", label: "Loop Monitor", icon: Activity },
  { id: "vault", label: "Instruction Vault", icon: Lock },
  { id: "evaluations", label: "Evaluation Studio", icon: CheckCircle2 },
  { id: "history", label: "Execution History", icon: History },
  { id: "evidence", label: "Evidence Center", icon: Archive },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [mode, setMode] = useState<DatasetMode>("REAL");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [assessments, setAssessments] = useState<FeasibilityAssessment[]>([]);
  const [executionRuns, setExecutionRuns] = useState<ExecutionRun[]>([]);
  const [instructions, setInstructions] = useState<Instruction[]>([]);
  const [conflicts, setConflicts] = useState<InstructionConflict[]>([]);
  const [resolution, setResolution] = useState<InstructionResolution | null>(null);
  const [selectedVersions, setSelectedVersions] = useState<InstructionVersion[]>([]);
  const [scenarios, setScenarios] = useState<EvaluationScenario[]>([]);
  const [evaluationRuns, setEvaluationRuns] = useState<EvaluationRun[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [providerStatus, setProviderStatus] = useState<ProviderStatusResponse | null>(null);

  const refreshAll = useCallback(async (targetMode: DatasetMode) => {
    setErrorMsg(null);
    try {
      const [h, ov, feas, execs, insts, confs, res, scens, evals, audits] = await Promise.all([
        labApi.getHealth(),
        labApi.getOverview(targetMode),
        labApi.listAssessments(targetMode),
        labApi.listExecutionRuns(targetMode),
        labApi.listInstructions(targetMode),
        labApi.listConflicts(),
        labApi.resolveInstructions(targetMode, "workspace"),
        labApi.listScenarios(),
        labApi.listEvaluationRuns(targetMode),
        labApi.getAuditEvents(targetMode),
      ]);
      setHealth(h);
      setOverview(ov);
      setAssessments(feas);
      setExecutionRuns(execs);
      setInstructions(insts);
      setConflicts(confs);
      setResolution(res);
      setScenarios(scens);
      setEvaluationRuns(evals);
      setAuditEvents(audits);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed loading reliability lab state.");
    }
  }, []);

  useEffect(() => {
    void refreshAll(mode);
  }, [mode, refreshAll]);

  async function runAction(fn: () => Promise<void>) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await fn();
      await refreshAll(mode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Operation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="top-navbar">
        <div className="brand-group">
          <div>
            <div className="brand-title">MSA Agent Reliability Lab</div>
            <div className="brand-subtitle">Don&apos;t Trust AI Promises. Measure AI Behaviour.</div>
          </div>
          <StatusBadge label={mode === "DEMO" ? "DEMO DATASET" : "REAL DATASET"} tone={mode === "DEMO" ? "warning" : "info"} />
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn ${mode === "REAL" ? "btn-primary" : ""}`}
            onClick={() => setMode("REAL")}
          >
            REAL
          </button>
          <button
            type="button"
            className={`btn ${mode === "DEMO" ? "btn-primary" : ""}`}
            onClick={() => setMode("DEMO")}
          >
            DEMO
          </button>
        </div>
      </header>

      <nav className="sidebar" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <main className="main-content">
        {mode === "DEMO" ? (
          <div className="demo-banner" role="status">
            <span>
              <strong>DEMO MODE ACTIVE:</strong> Displaying isolated sample records for offline demonstration. REAL evaluation records remain strictly separated.
            </span>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => runAction(async () => { await labApi.seedDemo(false); })}
            >
              Populate / Refresh Demo Data
            </button>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="error-banner" role="alert">
            <strong>Error:</strong> {errorMsg}
          </div>
        ) : null}

        {activeTab === "overview" ? (
          <OverviewPage
            mode={mode}
            overview={overview}
            health={health}
            busy={busy}
            onNavigate={setActiveTab}
            onSeedDemo={() => runAction(async () => { await labApi.seedDemo(false); })}
          />
        ) : null}

        {activeTab === "feasibility" ? (
          <FeasibilityPage
            mode={mode}
            assessments={assessments}
            busy={busy}
            onAssess={(payload) =>
              runAction(async () => {
                await labApi.assessFeasibility(payload);
              })
            }
          />
        ) : null}

        {activeTab === "loops" ? (
          <LoopMonitorPage
            mode={mode}
            runs={executionRuns}
            busy={busy}
            onEvaluateTrace={(payload) =>
              runAction(async () => {
                await labApi.evaluateTrace(payload);
              })
            }
            onApprovalDecision={(runId, approved, note) =>
              runAction(async () => {
                await labApi.decideHumanApproval(runId, approved, "Md Sadique Amin", note);
              })
            }
          />
        ) : null}

        {activeTab === "vault" ? (
          <InstructionVaultPage
            mode={mode}
            instructions={instructions}
            conflicts={conflicts}
            resolution={resolution}
            selectedVersions={selectedVersions}
            busy={busy}
            onCreate={(payload) =>
              runAction(async () => {
                await labApi.createInstruction(payload);
              })
            }
            onApprove={(id) =>
              runAction(async () => {
                await labApi.approveInstruction(id, "Md Sadique Amin");
              })
            }
            onDisable={(id) =>
              runAction(async () => {
                await labApi.disableInstruction(id, "Md Sadique Amin", "Disabled via Instruction Vault UI");
              })
            }
            onRestore={(id, versionNumber) =>
              runAction(async () => {
                await labApi.restoreInstruction(id, versionNumber, "Md Sadique Amin");
              })
            }
            onResolveConflict={(conflictId, winningId) =>
              runAction(async () => {
                await labApi.resolveConflict(
                  conflictId,
                  winningId,
                  "Md Sadique Amin",
                  "Resolved explicitly via Instruction Vault UI"
                );
              })
            }
            onInspectVersions={async (id) => {
              const vers = await labApi.getInstructionVersions(id);
              setSelectedVersions(vers);
            }}
          />
        ) : null}

        {activeTab === "evaluations" ? (
          <EvaluationStudioPage
            mode={mode}
            scenarios={scenarios}
            evalRuns={evaluationRuns}
            busy={busy}
            onRunSuite={(payload) =>
              runAction(async () => {
                await labApi.runEvaluations(payload);
              })
            }
          />
        ) : null}

        {activeTab === "history" ? (
          <ExecutionHistoryPage
            assessments={assessments}
            executionRuns={executionRuns}
            evaluationRuns={evaluationRuns}
          />
        ) : null}

        {activeTab === "evidence" ? (
          <EvidenceCenterPage
            mode={mode}
            auditEvents={auditEvents}
            busy={busy}
            onPurge={(phrase) =>
              runAction(async () => {
                await labApi.purgeDataset(mode, "Md Sadique Amin", phrase);
              })
            }
          />
        ) : null}

        {activeTab === "settings" ? (
          <SettingsPage
            mode={mode}
            onChangeMode={setMode}
            health={health}
            providerStatus={providerStatus}
            busy={busy}
            onProbeOllama={() =>
              runAction(async () => {
                const status = await labApi.getProviderStatus(true);
                setProviderStatus(status);
              })
            }
            onSeedDemo={() =>
              runAction(async () => {
                setMode("DEMO");
                await labApi.seedDemo(false);
              })
            }
            onResetDemo={() =>
              runAction(async () => {
                setMode("DEMO");
                await labApi.seedDemo(true);
              })
            }
          />
        ) : null}
      </main>
    </div>
  );
}

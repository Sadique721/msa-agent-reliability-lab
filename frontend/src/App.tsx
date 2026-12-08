import { useCallback, useEffect, useState } from "react";
import { AppShell } from "./components/AppShell";
import { ErrorState, ToastBanner } from "./components/StudioUi";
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

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [mode, setMode] = useState<DatasetMode>("REAL");
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("msa-lab-studio-theme");
      if (saved === "light" || saved === "dark") return saved;
    }
    return "light";
  });
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("msa-lab-studio-theme", theme);
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }, [theme]);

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

  async function runAction(fn: () => Promise<void>, successNotice?: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await fn();
      await refreshAll(mode);
      if (successNotice) {
        setToastMsg(successNotice);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Operation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        setToastMsg(null);
      }}
      mode={mode}
      onChangeMode={setMode}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
      health={health}
      busy={busy}
      onSeedDemo={() =>
        runAction(async () => {
          await labApi.seedDemo(false);
        }, "Isolated DEMO dataset populated.")
      }
    >
      <ToastBanner message={toastMsg} onDismiss={() => setToastMsg(null)} />
      {errorMsg ? <ErrorState message={errorMsg} onRetry={() => void refreshAll(mode)} /> : null}

      {activeTab === "overview" ? (
        <OverviewPage
          mode={mode}
          overview={overview}
          health={health}
          busy={busy}
          onNavigate={setActiveTab}
          onSeedDemo={() =>
            runAction(async () => {
              await labApi.seedDemo(false);
            }, "Isolated DEMO dataset populated.")
          }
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
            }, "Feasibility assessment recorded.")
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
            }, "Execution trace evaluated.")
          }
          onApprovalDecision={(runId, approved, note) =>
            runAction(async () => {
              await labApi.decideHumanApproval(runId, approved, "Md Sadique Amin", note);
            }, approved ? "Recovery approved." : "Recovery rejected.")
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
            }, "Instruction saved with immutable version v1.")
          }
          onApprove={(id) =>
            runAction(async () => {
              await labApi.approveInstruction(id, "Md Sadique Amin");
            }, "Instruction approved.")
          }
          onDisable={(id) =>
            runAction(async () => {
              await labApi.disableInstruction(id, "Md Sadique Amin", "Disabled via Instruction Vault UI");
            }, "Instruction disabled cleanly (history preserved).")
          }
          onRestore={(id, versionNumber) =>
            runAction(async () => {
              await labApi.restoreInstruction(id, versionNumber, "Md Sadique Amin");
            }, `Restored from version v${versionNumber}.`)
          }
          onResolveConflict={(conflictId, winningId) =>
            runAction(async () => {
              await labApi.resolveConflict(
                conflictId,
                winningId,
                "Md Sadique Amin",
                "Resolved explicitly via Instruction Vault UI"
              );
            }, "Conflict resolved explicitly.")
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
            }, "12-category evaluation suite completed.")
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
            }, `Purged ${mode} records cleanly.`)
          }
        />
      ) : null}

      {activeTab === "settings" ? (
        <SettingsPage
          mode={mode}
          onChangeMode={setMode}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
          health={health}
          providerStatus={providerStatus}
          busy={busy}
          onProbeOllama={() =>
            runAction(async () => {
              const status = await labApi.getProviderStatus(true);
              setProviderStatus(status);
            }, "Ollama endpoint probed.")
          }
          onSeedDemo={() =>
            runAction(async () => {
              setMode("DEMO");
              await labApi.seedDemo(false);
            }, "Demo dataset seeded.")
          }
          onResetDemo={() =>
            runAction(async () => {
              setMode("DEMO");
              await labApi.seedDemo(true);
            }, "Demo dataset reset.")
          }
        />
      ) : null}
    </AppShell>
  );
}

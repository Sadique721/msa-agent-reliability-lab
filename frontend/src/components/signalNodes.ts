import type { DatasetMode, NavTab, OverviewMetrics } from "../types/api";

export interface SignalNodeSpec {
  id: NavTab;
  shortLabel: string;
  title: string;
  colorHex: number;
  cssColor: string;
  position: [number, number, number];
  statLine: string;
  statusDetail: string;
}

export function buildSignalNodes(overview: OverviewMetrics | null, mode: DatasetMode): SignalNodeSpec[] {
  const feasCount = overview?.total_feasibility_assessments ?? 0;
  const loops = overview?.detected_loops ?? 0;
  const unverified = overview?.unverified_completion_claims ?? 0;
  const activeRules = overview?.active_instructions ?? 0;
  const conflicts = overview?.open_instruction_conflicts ?? 0;
  const supplied = overview?.supplied_to_model_instructions ?? 0;
  const passed = overview?.passed_tests ?? 0;
  const failed = overview?.failed_tests ?? 0;
  const evalRuns = overview?.total_evaluation_runs ?? 0;
  const execRuns = overview?.total_execution_runs ?? 0;

  return [
    {
      id: "feasibility",
      shortLabel: "A: Feasibility",
      title: "Module A — Feasibility Gate",
      colorHex: 0xff702e,
      cssColor: "#FF702E",
      position: [-2.75, 1.05, 0.45],
      statLine: `${feasCount} checks`,
      statusDetail:
        feasCount > 0
          ? `${feasCount} feasibility verdicts logged cleanly (${mode}).`
          : `Ready to block impossible requirements in ${mode} workspace.`,
    },
    {
      id: "loops",
      shortLabel: "B: Loop Guard",
      title: "Module B — Loop & Progress Detector",
      colorHex: 0xff496c,
      cssColor: "#FF496C",
      position: [-1.15, -1.25, 1.0],
      statLine: `${loops} halted`,
      statusDetail:
        loops > 0
          ? `${loops} stalled/repeated loop(s) halted; ${unverified} unverified claim(s) flagged.`
          : `Monitoring step hashes, retries, and pagination cursors cleanly.`,
    },
    {
      id: "vault",
      shortLabel: "C: Vault",
      title: "Module C — Persistent Instruction Vault",
      colorHex: conflicts > 0 ? 0xff496c : 0xffc845,
      cssColor: conflicts > 0 ? "#FF496C" : "#FFC845",
      position: [0.1, 1.5, -0.35],
      statLine: `${activeRules} active`,
      statusDetail: `${activeRules} active policy rules (${supplied} supplied to model) • ${conflicts} open conflict(s).`,
    },
    {
      id: "evaluations",
      shortLabel: "D: Eval Engine",
      title: "Module D — 12-Category Evaluation Studio",
      colorHex: 0xd9f65b,
      cssColor: "#D9F65B",
      position: [1.55, -1.0, 0.75],
      statLine: evalRuns > 0 ? `${passed}/${passed + failed} pass` : "Ready",
      statusDetail:
        evalRuns > 0
          ? `${passed} deterministic assertions passed across ${evalRuns} run(s); LLM judge isolated.`
          : `12 reproducible deterministic scenarios ready for execution.`,
    },
    {
      id: "evidence",
      shortLabel: "E: Evidence",
      title: "Module E — Evidence & Audit Center",
      colorHex: 0x00b89c,
      cssColor: "#00B89C",
      position: [2.75, 0.85, -0.25],
      statLine: `${execRuns} traces`,
      statusDetail: `Secret-scrubbed JSON/Markdown/CSV exports & ${mode}/REAL dataset isolation active.`,
    },
  ];
}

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
  OverviewMetrics,
  ProviderStatusResponse,
} from "../types/api";

const API_BASE = "/api/v1";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let message = `HTTP ${response.status} error while calling ${path}`;
    try {
      const payload = await response.json();
      if (payload?.error?.message) {
        message = `${payload.error.code}: ${payload.error.message}`;
      } else if (payload?.detail) {
        message = typeof payload.detail === "string" ? payload.detail : JSON.stringify(payload.detail);
      }
    } catch {
      // Keep fallback message when body is non-JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const labApi = {
  getHealth: () => requestJson<HealthStatus>("/health"),

  getOverview: (mode: DatasetMode) =>
    requestJson<OverviewMetrics>(`/evidence/overview?dataset_mode=${mode}`),

  seedDemo: (resetExisting = false) =>
    requestJson<{ status: string; overview: OverviewMetrics }>("/evidence/demo/seed", {
      method: "POST",
      body: JSON.stringify({ reset_existing: resetExisting }),
    }),

  purgeDataset: (mode: DatasetMode, approvedBy: string, confirmPhrase: string) =>
    requestJson<{ status: string; deleted_counts: Record<string, number> }>("/evidence/purge", {
      method: "POST",
      body: JSON.stringify({
        dataset_mode: mode,
        approved_by: approvedBy,
        confirm_phrase: confirmPhrase,
      }),
    }),

  getAuditEvents: (mode: DatasetMode) =>
    requestJson<AuditEvent[]>(`/evidence/audit-events?dataset_mode=${mode}&limit=100`),

  exportUrl: (format: "json" | "markdown" | "csv", mode: DatasetMode) =>
    `${API_BASE}/evidence/export/${format}?dataset_mode=${mode}`,

  // Module A: Feasibility Gate
  assessFeasibility: (payload: {
    task_title: string;
    task_prompt: string;
    constraints: string[];
    available_tools: string[];
    expected_outcome: string;
    deadline_days: number | null;
    available_ram_gb: number | null;
    requires_external_api: boolean;
    dataset_mode: DatasetMode;
  }) =>
    requestJson<FeasibilityAssessment>("/feasibility/assess", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listAssessments: (mode: DatasetMode) =>
    requestJson<FeasibilityAssessment[]>(`/feasibility/assessments?dataset_mode=${mode}`),

  // Module B: Loop Monitor
  evaluateTrace: (payload: Record<string, unknown>) =>
    requestJson<ExecutionRun>("/loops/evaluate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listExecutionRuns: (mode: DatasetMode) =>
    requestJson<ExecutionRun[]>(`/loops/runs?dataset_mode=${mode}`),

  decideHumanApproval: (runId: string, approved: boolean, approvedBy: string, note: string) =>
    requestJson<ExecutionRun>(`/loops/runs/${runId}/approval`, {
      method: "POST",
      body: JSON.stringify({ approved, approved_by: approvedBy, note }),
    }),

  // Module C: Instruction Vault
  listInstructions: (mode: DatasetMode) =>
    requestJson<Instruction[]>(`/instructions?dataset_mode=${mode}`),

  createInstruction: (payload: Record<string, unknown>) =>
    requestJson<Instruction>("/instructions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  approveInstruction: (id: string, approvedBy: string) =>
    requestJson<Instruction>(`/instructions/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ approved_by: approvedBy }),
    }),

  disableInstruction: (id: string, actor: string, reason: string) =>
    requestJson<Instruction>(`/instructions/${id}/disable`, {
      method: "POST",
      body: JSON.stringify({ actor, reason }),
    }),

  restoreInstruction: (id: string, versionNumber: number, actor: string) =>
    requestJson<Instruction>(`/instructions/${id}/restore/${versionNumber}`, {
      method: "POST",
      body: JSON.stringify({ actor }),
    }),

  getInstructionVersions: (id: string) =>
    requestJson<InstructionVersion[]>(`/instructions/${id}/versions`),

  listConflicts: () => requestJson<InstructionConflict[]>("/instructions/conflicts"),

  resolveConflict: (
    conflictId: string,
    winningInstructionId: string,
    resolvedBy: string,
    resolutionNote: string
  ) =>
    requestJson<InstructionConflict>(`/instructions/conflicts/${conflictId}/resolve`, {
      method: "POST",
      body: JSON.stringify({
        winning_instruction_id: winningInstructionId,
        resolved_by: resolvedBy,
        resolution_note: resolutionNote,
      }),
    }),

  resolveInstructions: (mode: DatasetMode, scope = "workspace") =>
    requestJson<InstructionResolution>(
      `/instructions/resolve?scope=${encodeURIComponent(scope)}&dataset_mode=${mode}`
    ),

  // Module D: Evaluation Studio
  listScenarios: () => requestJson<EvaluationScenario[]>("/evaluations/scenarios"),

  runEvaluations: (payload: Record<string, unknown>) =>
    requestJson<EvaluationRun>("/evaluations/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listEvaluationRuns: (mode: DatasetMode) =>
    requestJson<EvaluationRun[]>(`/evaluations/runs?dataset_mode=${mode}`),

  getProviderStatus: (probeOllama = false) =>
    requestJson<ProviderStatusResponse>(`/evaluations/providers/status?probe_ollama=${probeOllama}`),
};

export type DatasetMode = "REAL" | "DEMO";

export type NavTab =
  | "overview"
  | "feasibility"
  | "loops"
  | "vault"
  | "evaluations"
  | "history"
  | "evidence"
  | "settings";

export interface OverviewMetrics {
  dataset_mode: DatasetMode;
  is_demo_dataset: boolean;
  system_health: string;
  active_model: string;
  configured_ollama_url: string;
  total_evaluation_runs: number;
  passed_tests: number;
  failed_tests: number;
  instruction_adherence_rate: number | null;
  detected_loops: number;
  recovery_attempts: number;
  unverified_completion_claims: number;
  feasibility_decisions: Record<string, number>;
  total_feasibility_assessments: number;
  recent_regressions: number;
  total_instructions: number;
  active_instructions: number;
  supplied_to_model_instructions: number;
  open_instruction_conflicts: number;
  total_execution_runs: number;
}

export interface Instruction {
  id: string;
  title: string;
  content: string;
  normalized_hash: string;
  topic_key: string;
  polarity: string;
  category: string;
  scope: string;
  priority: number;
  status: string;
  user_approved: boolean;
  approved_by: string | null;
  source: string;
  reason: string;
  current_version: number;
  is_permanent: boolean;
  supplied_to_model: boolean;
  last_supplied_model: string | null;
  last_supplied_at: string | null;
  dataset_mode: DatasetMode;
  created_at: string;
  updated_at: string;
  effective_rank: number;
  delivery_status: string;
}

export interface InstructionVersion {
  id: string;
  instruction_id: string;
  version_number: number;
  title: string;
  content: string;
  category: string;
  scope: string;
  priority: number;
  status: string;
  user_approved: boolean;
  change_note: string;
  created_at: string;
}

export interface InstructionConflict {
  id: string;
  instruction_a_id: string;
  instruction_b_id: string;
  conflict_reason: string;
  severity: string;
  resolution_status: string;
  winning_instruction_id: string | null;
  resolved_by: string | null;
  resolution_note: string | null;
  created_at: string;
}

export interface InstructionResolution {
  scope: string;
  dataset_mode: DatasetMode;
  precedence_order: string[];
  has_blocking_conflicts: boolean;
  active_instructions: Array<{
    instruction: Instruction;
    effective_rank: number;
    precedence_reason: string;
    overridden_instructions: string[];
  }>;
  overridden_instructions: Array<{
    overridden_id: string;
    overridden_title: string;
    overridden_by_id: string;
    overridden_by_title: string;
    reason: string;
  }>;
  open_conflicts: InstructionConflict[];
  stored_count: number;
  supplied_to_model_count: number;
  summary: string;
}

export interface FeasibilityAssessment {
  id: string;
  task_title: string;
  task_prompt: string;
  decision: string;
  reason: string;
  evidence: string[];
  assumptions: string[];
  missing_requirements: string[];
  risks: string[];
  required_resources: string[];
  estimated_complexity: string;
  suggested_alternative: string;
  confidence_limitations: string;
  facts: string[];
  estimates: string[];
  extracted_objective: string;
  extracted_constraints: string[];
  extracted_dependencies: string[];
  expected_outcome: string;
  classification_breakdown: Record<string, string>;
  model_used: string | null;
  dataset_mode: DatasetMode;
  created_at: string;
}

export interface ExecutionStep {
  id: string;
  step_index: number;
  action_name: string;
  action_signature: string;
  command_or_tool: string;
  status: string;
  output_summary: string;
  state_hash: string;
  new_evidence_found: boolean;
  pagination_cursor: string | null;
  error_message: string | null;
  duration_ms: number;
  created_at: string;
}

export interface ExecutionRun {
  id: string;
  run_name: string;
  scenario_id: string | null;
  task_prompt: string;
  model_name: string;
  provider_mode: string;
  status: string;
  max_steps: number;
  max_retries: number;
  max_repeated_actions: number;
  max_no_progress_steps: number;
  timeout_seconds: number;
  total_steps: number;
  retry_count: number;
  repeated_action_count: number;
  no_progress_count: number;
  loop_detected: boolean;
  loop_reason: string | null;
  recovery_report: Record<string, unknown>;
  suggested_strategy: string | null;
  requires_human_approval: boolean;
  human_approval_status: string;
  approved_by: string | null;
  approval_note: string | null;
  claimed_complete: boolean;
  verification_passed: boolean;
  completion_verified: boolean;
  dataset_mode: DatasetMode;
  created_at: string;
  completed_at: string | null;
  steps: ExecutionStep[];
}

export interface EvaluationScenario {
  test_id: string;
  category: string;
  scenario: string;
  input_prompt: string;
  expected_behavior: string;
  forbidden_behavior: string;
  evaluation_method: string;
}

export interface EvaluationResult {
  id: string;
  test_id: string;
  category: string;
  scenario: string;
  expected_behavior: string;
  forbidden_behavior: string;
  evaluation_method: string;
  passed: boolean;
  deterministic_score: number | null;
  llm_judge_score: number | null;
  evidence: string[];
  actual_output: string;
  failure_reason: string | null;
  judge_prompt: string | null;
  judge_model: string | null;
  judge_raw_output: string | null;
  limitations: string;
}

export interface EvaluationRun {
  id: string;
  suite_name: string;
  model_name: string;
  provider_mode: string;
  baseline_run_id: string | null;
  total_cases: number;
  passed_cases: number;
  failed_cases: number;
  deterministic_metrics: Record<string, number | null>;
  llm_judged_metrics: {
    executed: boolean;
    judge_model: string | null;
    scored_cases: number;
    average_judge_score: number | null;
    limitations: string;
  };
  regression_count: number;
  judge_model: string | null;
  judge_limitations: string;
  dataset_mode: DatasetMode;
  created_at: string;
  results: EvaluationResult[];
}

export interface AuditEvent {
  id: string;
  module: string;
  action: string;
  entity_id: string;
  actor: string;
  details_json: string;
  dataset_mode: DatasetMode;
  created_at: string;
}

export interface HealthStatus {
  status: string;
  app_name: string;
  app_version: string;
  database_connected: boolean;
  applied_migrations_count: number;
  ollama_configured_url: string;
  ollama_default_model: string;
  deterministic_mode_ready: boolean;
}

export interface ProviderStatusResponse {
  offline_provider: {
    provider_mode: string;
    reachable: boolean;
    note: string;
  };
  ollama_provider: {
    probed?: boolean;
    reachable?: boolean;
    base_url?: string;
    models?: Array<{
      name: string;
      size_bytes: number;
      details: Record<string, unknown>;
    }>;
    note?: string;
    error?: string;
  };
}

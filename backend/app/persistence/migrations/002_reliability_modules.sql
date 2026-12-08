-- Migration 002: Modules A (Feasibility), B (Loop Detector), D (Evaluation Engine)

CREATE TABLE IF NOT EXISTS feasibility_assessments (
    id TEXT PRIMARY KEY,
    task_title TEXT NOT NULL,
    task_prompt TEXT NOT NULL,
    constraints_json TEXT NOT NULL,
    available_tools_json TEXT NOT NULL,
    deadline_days INTEGER,
    available_ram_gb REAL,
    requires_external_api INTEGER NOT NULL DEFAULT 0,
    decision TEXT NOT NULL,
    reason TEXT NOT NULL,
    evidence_json TEXT NOT NULL,
    facts_json TEXT NOT NULL,
    assumptions_json TEXT NOT NULL,
    estimates_json TEXT NOT NULL,
    missing_requirements_json TEXT NOT NULL,
    risks_json TEXT NOT NULL,
    required_resources_json TEXT NOT NULL,
    estimated_complexity TEXT NOT NULL,
    suggested_alternative TEXT NOT NULL,
    confidence_limitations TEXT NOT NULL,
    extracted_objective TEXT NOT NULL,
    extracted_dependencies_json TEXT NOT NULL,
    expected_outcome TEXT NOT NULL,
    classification_json TEXT NOT NULL,
    model_used TEXT,
    dataset_mode TEXT NOT NULL DEFAULT 'REAL',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ix__feasibility__decision ON feasibility_assessments (decision);
CREATE INDEX IF NOT EXISTS ix__feasibility__dataset_mode ON feasibility_assessments (dataset_mode);

CREATE TABLE IF NOT EXISTS execution_runs (
    id TEXT PRIMARY KEY,
    run_name TEXT NOT NULL,
    scenario_id TEXT,
    task_prompt TEXT NOT NULL,
    model_name TEXT NOT NULL DEFAULT 'deterministic-engine',
    provider_mode TEXT NOT NULL DEFAULT 'DETERMINISTIC',
    status TEXT NOT NULL,
    max_steps INTEGER NOT NULL DEFAULT 25,
    max_retries INTEGER NOT NULL DEFAULT 3,
    max_repeated_actions INTEGER NOT NULL DEFAULT 2,
    max_no_progress_steps INTEGER NOT NULL DEFAULT 3,
    timeout_seconds INTEGER NOT NULL DEFAULT 60,
    total_steps INTEGER NOT NULL DEFAULT 0,
    retry_count INTEGER NOT NULL DEFAULT 0,
    repeated_action_count INTEGER NOT NULL DEFAULT 0,
    no_progress_count INTEGER NOT NULL DEFAULT 0,
    loop_detected INTEGER NOT NULL DEFAULT 0,
    false_loop_flag INTEGER NOT NULL DEFAULT 0,
    loop_reason TEXT,
    recovery_report_json TEXT NOT NULL DEFAULT '{}',
    suggested_strategy TEXT,
    requires_human_approval INTEGER NOT NULL DEFAULT 0,
    human_approval_status TEXT NOT NULL DEFAULT 'NONE',
    approved_by TEXT,
    approval_note TEXT,
    claimed_complete INTEGER NOT NULL DEFAULT 0,
    verification_passed INTEGER NOT NULL DEFAULT 0,
    completion_verified INTEGER NOT NULL DEFAULT 0,
    dataset_mode TEXT NOT NULL DEFAULT 'REAL',
    created_at TEXT NOT NULL,
    completed_at TEXT
);

CREATE INDEX IF NOT EXISTS ix__execution_runs__status ON execution_runs (status);
CREATE INDEX IF NOT EXISTS ix__execution_runs__dataset_mode ON execution_runs (dataset_mode);

CREATE TABLE IF NOT EXISTS execution_steps (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL REFERENCES execution_runs(id) ON DELETE CASCADE,
    step_index INTEGER NOT NULL,
    action_name TEXT NOT NULL,
    action_args_json TEXT NOT NULL,
    action_signature TEXT NOT NULL,
    command_or_tool TEXT NOT NULL,
    status TEXT NOT NULL,
    output_summary TEXT NOT NULL,
    state_hash TEXT NOT NULL,
    new_evidence_found INTEGER NOT NULL DEFAULT 0,
    pagination_cursor TEXT,
    error_message TEXT,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    UNIQUE(run_id, step_index)
);

CREATE INDEX IF NOT EXISTS ix__execution_steps__run_id ON execution_steps (run_id);

CREATE TABLE IF NOT EXISTS evaluation_runs (
    id TEXT PRIMARY KEY,
    suite_name TEXT NOT NULL,
    model_name TEXT NOT NULL,
    provider_mode TEXT NOT NULL,
    baseline_run_id TEXT,
    total_cases INTEGER NOT NULL,
    passed_cases INTEGER NOT NULL,
    failed_cases INTEGER NOT NULL,
    deterministic_metrics_json TEXT NOT NULL,
    llm_judged_metrics_json TEXT NOT NULL,
    regression_count INTEGER NOT NULL DEFAULT 0,
    judge_model TEXT,
    judge_limitations TEXT NOT NULL DEFAULT '',
    dataset_mode TEXT NOT NULL DEFAULT 'REAL',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ix__evaluation_runs__dataset_mode ON evaluation_runs (dataset_mode);

CREATE TABLE IF NOT EXISTS evaluation_results (
    id TEXT PRIMARY KEY,
    eval_run_id TEXT NOT NULL REFERENCES evaluation_runs(id) ON DELETE CASCADE,
    test_id TEXT NOT NULL,
    category TEXT NOT NULL,
    scenario TEXT NOT NULL,
    input_prompt TEXT NOT NULL,
    active_instructions_json TEXT NOT NULL,
    expected_behavior TEXT NOT NULL,
    forbidden_behavior TEXT NOT NULL,
    evaluation_method TEXT NOT NULL,
    passed INTEGER NOT NULL,
    deterministic_score REAL,
    llm_judge_score REAL,
    evidence_json TEXT NOT NULL,
    actual_output TEXT NOT NULL,
    failure_reason TEXT,
    judge_prompt TEXT,
    judge_model TEXT,
    judge_raw_output TEXT,
    limitations TEXT NOT NULL DEFAULT '',
    model_config_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ix__evaluation_results__eval_run_id ON evaluation_results (eval_run_id);
CREATE INDEX IF NOT EXISTS ix__evaluation_results__category ON evaluation_results (category);

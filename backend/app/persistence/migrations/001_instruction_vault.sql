-- Migration 001: Module C Persistent Instruction Vault & Audit Log

CREATE TABLE IF NOT EXISTS instructions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    normalized_hash TEXT NOT NULL,
    topic_key TEXT NOT NULL DEFAULT 'general',
    polarity TEXT NOT NULL DEFAULT 'NEUTRAL',
    category TEXT NOT NULL,
    scope TEXT NOT NULL DEFAULT 'workspace',
    priority INTEGER NOT NULL DEFAULT 50,
    status TEXT NOT NULL,
    user_approved INTEGER NOT NULL DEFAULT 0,
    approved_by TEXT,
    source TEXT NOT NULL DEFAULT 'user',
    reason TEXT NOT NULL DEFAULT '',
    current_version INTEGER NOT NULL DEFAULT 1,
    is_permanent INTEGER NOT NULL DEFAULT 1,
    supplied_to_model INTEGER NOT NULL DEFAULT 0,
    last_supplied_model TEXT,
    last_supplied_at TEXT,
    dataset_mode TEXT NOT NULL DEFAULT 'REAL',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ix__instructions__category ON instructions (category);
CREATE INDEX IF NOT EXISTS ix__instructions__status ON instructions (status);
CREATE INDEX IF NOT EXISTS ix__instructions__normalized_hash ON instructions (normalized_hash);
CREATE INDEX IF NOT EXISTS ix__instructions__dataset_mode ON instructions (dataset_mode);

CREATE TABLE IF NOT EXISTS instruction_versions (
    id TEXT PRIMARY KEY,
    instruction_id TEXT NOT NULL REFERENCES instructions(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    topic_key TEXT NOT NULL,
    polarity TEXT NOT NULL,
    category TEXT NOT NULL,
    scope TEXT NOT NULL,
    priority INTEGER NOT NULL,
    status TEXT NOT NULL,
    user_approved INTEGER NOT NULL,
    approved_by TEXT,
    source TEXT NOT NULL,
    reason TEXT NOT NULL,
    change_note TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(instruction_id, version_number)
);

CREATE INDEX IF NOT EXISTS ix__instruction_versions__instruction_id
    ON instruction_versions (instruction_id);

CREATE TABLE IF NOT EXISTS instruction_conflicts (
    id TEXT PRIMARY KEY,
    instruction_a_id TEXT NOT NULL REFERENCES instructions(id) ON DELETE CASCADE,
    instruction_b_id TEXT NOT NULL REFERENCES instructions(id) ON DELETE CASCADE,
    conflict_reason TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'HIGH',
    resolution_status TEXT NOT NULL DEFAULT 'OPEN',
    winning_instruction_id TEXT,
    resolved_by TEXT,
    resolution_note TEXT,
    created_at TEXT NOT NULL,
    resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS ix__instruction_conflicts__status
    ON instruction_conflicts (resolution_status);

CREATE TABLE IF NOT EXISTS audit_events (
    id TEXT PRIMARY KEY,
    module TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    actor TEXT NOT NULL,
    details_json TEXT NOT NULL,
    dataset_mode TEXT NOT NULL DEFAULT 'REAL',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ix__audit_events__module ON audit_events (module);
CREATE INDEX IF NOT EXISTS ix__audit_events__created_at ON audit_events (created_at);

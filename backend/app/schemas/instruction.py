"""Pydantic v2 schemas for Module C (Persistent Instruction Vault)."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class InstructionCategory(str, Enum):
    """Supported instruction categories mapped to deterministic precedence."""

    SECURITY = "SECURITY"
    TASK = "TASK"
    PROJECT = "PROJECT"
    SESSION = "SESSION"
    GLOBAL = "GLOBAL"
    PREFERENCE = "PREFERENCE"


class InstructionStatus(str, Enum):
    """Lifecycle states for persistent instructions."""

    ACTIVE = "ACTIVE"
    PENDING_APPROVAL = "PENDING_APPROVAL"
    SUPERSEDED = "SUPERSEDED"
    DISABLED = "DISABLED"
    CONFLICTED = "CONFLICTED"


class InstructionPolarity(str, Enum):
    """Normalized directive polarity used for deterministic conflict detection."""

    REQUIRE = "REQUIRE"
    ALLOW = "ALLOW"
    FORBID = "FORBID"
    PREFER = "PREFER"
    NEUTRAL = "NEUTRAL"


class DatasetMode(str, Enum):
    """Strict isolation tag separating real runs from built-in demo records."""

    REAL = "REAL"
    DEMO = "DEMO"


class InstructionCreate(BaseModel):
    """Request payload for creating a new persistent instruction."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=3, max_length=200)
    content: str = Field(min_length=5, max_length=4000)
    category: InstructionCategory
    scope: str = Field(default="workspace", min_length=1, max_length=120)
    priority: int = Field(default=50, ge=1, le=99)
    user_approved: bool = Field(default=False)
    approved_by: str | None = Field(default=None, max_length=120)
    source: str = Field(default="user", min_length=1, max_length=120)
    reason: str = Field(default="", max_length=1000)
    is_permanent: bool = Field(default=True)
    topic_key: str | None = Field(default=None, max_length=120)
    polarity: InstructionPolarity | None = Field(default=None)
    dataset_mode: DatasetMode = Field(default=DatasetMode.REAL)
    allow_duplicate: bool = Field(default=False)


class InstructionUpdate(BaseModel):
    """Request payload for updating an existing instruction (always creates a new version)."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=3, max_length=200)
    content: str | None = Field(default=None, min_length=5, max_length=4000)
    category: InstructionCategory | None = Field(default=None)
    scope: str | None = Field(default=None, min_length=1, max_length=120)
    priority: int | None = Field(default=None, ge=1, le=99)
    user_approved: bool | None = Field(default=None)
    approved_by: str | None = Field(default=None, max_length=120)
    source: str | None = Field(default=None, min_length=1, max_length=120)
    reason: str | None = Field(default=None, max_length=1000)
    is_permanent: bool | None = Field(default=None)
    topic_key: str | None = Field(default=None, max_length=120)
    polarity: InstructionPolarity | None = Field(default=None)
    change_note: str = Field(min_length=3, max_length=500)
    confirm_priority_change: bool = Field(default=False)
    confirm_overwrite_approved: bool = Field(default=False)


class InstructionDeleteRequest(BaseModel):
    """Explicit confirmation payload required to delete an instruction."""

    model_config = ConfigDict(extra="forbid")

    approved_by: str = Field(min_length=2, max_length=120)
    confirm_phrase: str = Field(min_length=1, max_length=64)
    reason: str = Field(min_length=3, max_length=500)


class ConflictResolveRequest(BaseModel):
    """Explicit human decision resolving a priority-tie instruction conflict."""

    model_config = ConfigDict(extra="forbid")

    winning_instruction_id: str = Field(min_length=1, max_length=64)
    resolved_by: str = Field(min_length=2, max_length=120)
    resolution_note: str = Field(min_length=3, max_length=500)


class MarkSuppliedRequest(BaseModel):
    """Marks instructions explicitly supplied to a real active model prompt."""

    model_config = ConfigDict(extra="forbid")

    instruction_ids: list[str] = Field(min_length=1)
    model_name: str = Field(min_length=1, max_length=120)


class InstructionVersionResponse(BaseModel):
    """Immutable historical version record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    instruction_id: str
    version_number: int
    title: str
    content: str
    topic_key: str
    polarity: str
    category: str
    scope: str
    priority: int
    status: str
    user_approved: bool
    approved_by: str | None
    source: str
    reason: str
    change_note: str
    created_at: str


class InstructionResponse(BaseModel):
    """Public instruction representation with explicit stored vs supplied metadata."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    content: str
    normalized_hash: str
    topic_key: str
    polarity: str
    category: str
    scope: str
    priority: int
    status: str
    user_approved: bool
    approved_by: str | None
    source: str
    reason: str
    current_version: int
    is_permanent: bool
    supplied_to_model: bool
    last_supplied_model: str | None
    last_supplied_at: str | None
    dataset_mode: str
    created_at: str
    updated_at: str
    effective_rank: int
    delivery_status: str


class InstructionConflictResponse(BaseModel):
    """Detected instruction conflict record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    instruction_a_id: str
    instruction_b_id: str
    conflict_reason: str
    severity: str
    resolution_status: str
    winning_instruction_id: str | None
    resolved_by: str | None
    resolution_note: str | None
    created_at: str
    resolved_at: str | None


class ResolvedInstructionItem(BaseModel):
    """Single instruction entry in the deterministic resolved execution set."""

    instruction: InstructionResponse
    effective_rank: int
    precedence_reason: str
    overridden_instructions: list[str]


class InstructionResolutionResponse(BaseModel):
    """Deterministic active instruction set before execution."""

    scope: str
    dataset_mode: str
    precedence_order: list[str]
    has_blocking_conflicts: bool
    active_instructions: list[ResolvedInstructionItem]
    overridden_instructions: list[dict[str, str]]
    open_conflicts: list[InstructionConflictResponse]
    stored_count: int
    supplied_to_model_count: int
    summary: str


class AuditEventResponse(BaseModel):
    """Audit event record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    module: str
    action: str
    entity_id: str
    actor: str
    details_json: str
    dataset_mode: str
    created_at: str

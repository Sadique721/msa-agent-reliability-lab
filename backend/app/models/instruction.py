"""SQLAlchemy 2.1 ORM models for Module C (Persistent Instruction Vault) and Audit Events."""

from __future__ import annotations

from sqlalchemy import ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.persistence.database import Base


class Instruction(Base):
    """Persistent, versioned user/system instruction stored in SQLite."""

    __tablename__ = "instructions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    normalized_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    topic_key: Mapped[str] = mapped_column(String(120), nullable=False, default="general")
    polarity: Mapped[str] = mapped_column(String(24), nullable=False, default="NEUTRAL")
    category: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    scope: Mapped[str] = mapped_column(String(120), nullable=False, default="workspace")
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    status: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    user_approved: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    approved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    source: Mapped[str] = mapped_column(String(120), nullable=False, default="user")
    reason: Mapped[str] = mapped_column(Text, nullable=False, default="")
    current_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_permanent: Mapped[bool] = mapped_column(Integer, nullable=False, default=True)
    supplied_to_model: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    last_supplied_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    last_supplied_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    dataset_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="REAL", index=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)

    versions: Mapped[list[InstructionVersion]] = relationship(
        back_populates="instruction",
        cascade="all, delete-orphan",
        order_by="InstructionVersion.version_number.asc()",
    )


class InstructionVersion(Base):
    """Immutable historical snapshot created whenever an instruction is created or altered."""

    __tablename__ = "instruction_versions"
    __table_args__ = (
        UniqueConstraint("instruction_id", "version_number", name="uq__instruction_versions__inst_ver"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    instruction_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("instructions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    topic_key: Mapped[str] = mapped_column(String(120), nullable=False)
    polarity: Mapped[str] = mapped_column(String(24), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    scope: Mapped[str] = mapped_column(String(120), nullable=False)
    priority: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    user_approved: Mapped[bool] = mapped_column(Integer, nullable=False)
    approved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    source: Mapped[str] = mapped_column(String(120), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    change_note: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)

    instruction: Mapped[Instruction] = relationship(back_populates="versions")


class InstructionConflict(Base):
    """Explicit conflict record tracked whenever instructions clash."""

    __tablename__ = "instruction_conflicts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    instruction_a_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("instructions.id", ondelete="CASCADE"),
        nullable=False,
    )
    instruction_b_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("instructions.id", ondelete="CASCADE"),
        nullable=False,
    )
    conflict_reason: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, default="HIGH")
    resolution_status: Mapped[str] = mapped_column(String(24), nullable=False, default="OPEN", index=True)
    winning_instruction_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    resolved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    resolution_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    resolved_at: Mapped[str | None] = mapped_column(String(64), nullable=True)


class AuditEvent(Base):
    """Append-only audit trail recording all sensitive governance decisions."""

    __tablename__ = "audit_events"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    module: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(64), nullable=False)
    actor: Mapped[str] = mapped_column(String(120), nullable=False)
    details_json: Mapped[str] = mapped_column(Text, nullable=False)
    dataset_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="REAL")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False, index=True)

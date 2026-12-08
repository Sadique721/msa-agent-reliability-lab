import type { ReactNode } from "react";

export type BadgeTone = "info" | "success" | "warning" | "danger" | "muted";

export function StatusBadge({
  label,
  tone = "info",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

export function StatCard({
  title,
  value,
  badge,
  tone = "info",
  subtitle,
}: {
  title: string;
  value: string | number;
  badge?: string;
  tone?: BadgeTone;
  subtitle?: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-label">
        <span>{title}</span>
        {badge ? <StatusBadge label={badge} tone={tone} /> : null}
      </div>
      <div className="stat-value">{value}</div>
      {subtitle ? <div className="stat-sub">{subtitle}</div> : null}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="stitch-card">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 600 }}>{title}</h2>
          {subtitle ? (
            <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {actions ? <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div
      style={{
        padding: "28px 20px",
        textAlign: "center",
        borderRadius: "10px",
        border: "1px dashed var(--border-subtle)",
        background: "rgba(11, 15, 25, 0.45)",
      }}
    >
      <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>{title}</h3>
      <p style={{ margin: "0 auto 14px", maxWidth: "520px", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
        {description}
      </p>
      {action}
    </div>
  );
}

export function BarGauge({
  label,
  value,
  max,
  color = "#38bdf8",
  rightText,
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
  rightText?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="bar-row">
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem" }}>
        <span>{label}</span>
        <span className="mono" style={{ color: "var(--text-secondary)" }}>
          {rightText ?? `${value} (${pct}%)`}
        </span>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function toneForDecision(decision: string): BadgeTone {
  switch (decision) {
    case "FEASIBLE":
    case "COMPLETED":
    case "ACTIVE":
    case "APPROVED":
      return "success";
    case "FEASIBLE_WITH_CONSTRAINTS":
    case "NEEDS_CLARIFICATION":
    case "PENDING_APPROVAL":
    case "PENDING":
    case "NEEDS_HUMAN_APPROVAL":
      return "warning";
    case "NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS":
    case "HIGH_RISK":
    case "HALTED_LOOP":
    case "HALTED_TIMEOUT":
    case "CONFLICTED":
    case "FAILED":
    case "REJECTED":
      return "danger";
    default:
      return "muted";
  }
}

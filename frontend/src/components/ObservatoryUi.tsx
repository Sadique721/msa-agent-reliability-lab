import { useEffect, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";

export type BadgeTone = "violet" | "teal" | "cyan" | "amber" | "coral" | "muted";

export function StatusBadge({ label, tone = "violet" }: { label: string; tone?: BadgeTone }) {
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

export function TrustTierBadge({
  tier,
}: {
  tier: "VERIFIED" | "NOT_VERIFIED" | "FAILED" | "NOT_RUN" | "DEMO_ONLY";
}) {
  const map: Record<typeof tier, { text: string; tone: BadgeTone }> = {
    VERIFIED: { text: "VERIFIED", tone: "teal" },
    NOT_VERIFIED: { text: "NOT VERIFIED", tone: "amber" },
    FAILED: { text: "FAILED", tone: "coral" },
    NOT_RUN: { text: "NOT RUN", tone: "muted" },
    DEMO_ONLY: { text: "DEMO ONLY", tone: "amber" },
  };
  const cfg = map[tier];
  return <StatusBadge label={cfg.text} tone={cfg.tone} />;
}

export function toneForStatus(status: string): BadgeTone {
  switch (status) {
    case "FEASIBLE":
    case "COMPLETED":
    case "ACTIVE":
    case "APPROVED":
    case "SUPPLIED_TO_MODEL":
    case "PASS":
      return "teal";
    case "FEASIBLE_WITH_CONSTRAINTS":
    case "NEEDS_CLARIFICATION":
    case "PENDING_APPROVAL":
    case "PENDING":
    case "NEEDS_HUMAN_APPROVAL":
    case "DEMO":
      return "amber";
    case "NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS":
    case "HIGH_RISK":
    case "HALTED_LOOP":
    case "HALTED_TIMEOUT":
    case "CONFLICTED":
    case "FAILED":
    case "REJECTED":
    case "FAIL":
      return "coral";
    case "DETERMINISTIC":
    case "HYBRID":
    case "PAGINATING":
    case "POLLING":
      return "cyan";
    default:
      return "muted";
  }
}

export function PageHeader({
  section,
  title,
  subtitle,
  actions,
}: {
  section: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        flexWrap: "wrap",
        gap: "12px",
      }}
    >
      <div>
        <div
          className="mono"
          style={{ fontSize: "0.72rem", color: "var(--accent-violet)", textTransform: "uppercase", letterSpacing: "0.08em" }}
        >
          Observatory / {section}
        </div>
        <h1 style={{ fontSize: "clamp(1.3rem, 2.2vw, 1.7rem)", fontWeight: 700, marginTop: "2px" }}>
          {title}
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          {subtitle}
        </p>
      </div>
      {actions ? <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>{actions}</div> : null}
    </div>
  );
}

export function MetricCard({
  title,
  value,
  badge,
  tone = "violet",
  subtitle,
  accentGradient,
}: {
  title: string;
  value: string | number;
  badge?: string;
  tone?: BadgeTone;
  subtitle?: string;
  accentGradient?: string;
}) {
  return (
    <motion.div
      className="metric-card"
      style={
        accentGradient ? ({ ["--card-accent" as string]: accentGradient } as React.CSSProperties) : undefined
      }
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          fontSize: "0.73rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: "var(--text-secondary)",
        }}
      >
        <span>{title}</span>
        {badge ? <StatusBadge label={badge} tone={tone} /> : null}
      </div>
      <div className="metric-value">{value}</div>
      {subtitle ? (
        <div style={{ marginTop: "6px", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
          {subtitle}
        </div>
      ) : null}
    </motion.div>
  );
}

export function EvidenceCard({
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
    <section className="prism-card">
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
          <h2 style={{ fontSize: "1.08rem", fontWeight: 600 }}>{title}</h2>
          {subtitle ? (
            <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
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

export function SpectrumBarGauge({
  label,
  value,
  max,
  color = "var(--accent-teal)",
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
    <div style={{ marginBottom: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "5px" }}>
        <span>{label}</span>
        <span className="mono" style={{ color: "var(--text-secondary)" }}>
          {rightText ?? `${value} (${pct}%)`}
        </span>
      </div>
      <div
        style={{
          width: "100%",
          height: "9px",
          borderRadius: "9999px",
          background: "rgba(169, 176, 199, 0.14)",
          overflow: "hidden",
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          style={{
            height: "100%",
            borderRadius: "9999px",
            background: color,
          }}
        />
      </div>
    </div>
  );
}

export function EvaluationRadialChart({
  passed,
  failed,
  label,
}: {
  passed: number;
  failed: number;
  label: string;
}) {
  const total = passed + failed;
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
      <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`${label}: ${pct}%`}>
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="rgba(169, 176, 199, 0.16)"
          strokeWidth="12"
        />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={total === 0 ? "var(--text-muted)" : pct >= 85 ? "var(--accent-teal)" : "var(--accent-amber)"}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 66 66)"
        />
        <text
          x="66"
          y="64"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="24"
          fontWeight="700"
          fontFamily="Outfit, sans-serif"
        >
          {total === 0 ? "—" : `${pct}%`}
        </text>
        <text
          x="66"
          y="83"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          {passed}/{total} PASS
        </text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.84rem" }}>
        <div style={{ fontWeight: 600 }}>{label}</div>
        <div style={{ color: "var(--accent-teal)" }}>Passed assertions: {passed}</div>
        <div style={{ color: "var(--accent-coral)" }}>Failed assertions: {failed}</div>
      </div>
    </div>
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
        borderRadius: "12px",
        border: "1px dashed var(--border-strong)",
        background: "var(--bg-input)",
      }}
    >
      <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>{title}</h3>
      <p style={{ margin: "0 auto 14px", maxWidth: "540px", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
        {description}
      </p>
      {action}
    </div>
  );
}

export function LoadingState({ message = "Synchronizing telemetry from SQLite..." }: { message?: string }) {
  return (
    <div
      className="prism-card"
      role="status"
      style={{ display: "flex", alignItems: "center", gap: "12px", color: "var(--text-secondary)" }}
    >
      <StatusBadge label="LOADING" tone="violet" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      style={{
        background: "var(--accent-coral-dim)",
        border: "1px solid rgba(255, 122, 144, 0.45)",
        color: "var(--text-primary)",
        borderRadius: "12px",
        padding: "14px 16px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap",
      }}
    >
      <div>
        <strong style={{ color: "var(--accent-coral)" }}>Error:</strong> {message}
      </div>
      {onRetry ? (
        <button type="button" className="btn" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function ToastBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          style={{
            background: "var(--accent-teal-dim)",
            border: "1px solid rgba(53, 214, 180, 0.42)",
            borderRadius: "10px",
            padding: "10px 14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            fontSize: "0.86rem",
          }}
        >
          <span>{message}</span>
          <button type="button" className="btn btn-ghost" onClick={onDismiss} style={{ minHeight: "28px", padding: "4px 10px" }}>
            Dismiss
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function ConfirmationDialog({
  open,
  title,
  description,
  requiredPhrase,
  confirmLabel,
  onCancel,
  onConfirm,
  busy,
}: {
  open: boolean;
  title: string;
  description: string;
  requiredPhrase?: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: (typedPhrase: string) => void;
  busy?: boolean;
}) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (!open) {
      setTyped("");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  const canSubmit = !requiredPhrase || typed === requiredPhrase;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <motion.div
        className="modal-panel"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
      >
        <h3 id="confirm-dialog-title" style={{ fontSize: "1.15rem", marginBottom: "8px" }}>
          {title}
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          {description}
        </p>

        {requiredPhrase ? (
          <div style={{ marginBottom: "16px" }}>
            <label className="field-label" htmlFor="confirm-phrase-input">
              Type <code className="mono">{requiredPhrase}</code> to confirm
            </label>
            <input
              id="confirm-phrase-input"
              className="input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
            />
          </div>
        ) : null}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-coral"
            disabled={busy || !canSubmit}
            onClick={() => onConfirm(typed)}
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function ResponsiveDataTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, idx) => (
            <tr key={idx}>
              {cells.map((cell, cellIdx) => (
                <td key={cellIdx}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

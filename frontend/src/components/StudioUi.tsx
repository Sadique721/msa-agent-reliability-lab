import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

export type StudioTone = "tangerine" | "coral" | "pink" | "lime" | "teal" | "marigold" | "muted";

export function toneForStatus(status: string): StudioTone {
  const s = status.toUpperCase();
  if (
    s.includes("NOT_FEASIBLE") ||
    s.includes("FAIL") ||
    s.includes("HALTED") ||
    s.includes("CONFLICT") ||
    s.includes("BLOCK") ||
    s.includes("DISABLED") ||
    s.includes("HIGH")
  ) {
    return "coral";
  }
  if (
    s.includes("PENDING") ||
    s.includes("APPROVAL") ||
    s.includes("CLARIFICATION") ||
    s.includes("CONSTRAINTS") ||
    s.includes("DEMO") ||
    s.includes("WARN") ||
    s.includes("MEDIUM") ||
    s.includes("OVERRIDDEN")
  ) {
    return "marigold";
  }
  if (s.includes("COMPLETED") || s.includes("FEASIBLE") || s.includes("PASS") || s.includes("ACTIVE") || s.includes("HEALTHY") || s.includes("VERIFIED")) {
    return "teal";
  }
  if (s.includes("NOT_RUN") || s.includes("STORED_ONLY") || s.includes("NONE") || s.includes("EMPTY")) {
    return "muted";
  }
  return "tangerine";
}

export function StatusBadge({ label, tone = "tangerine" }: { label: string; tone?: StudioTone }) {
  return <span className={`kss-badge badge-${tone} mono`}>{label}</span>;
}

export function TrustTierBadge({
  tier,
}: {
  tier: "VERIFIED" | "DETERMINISTIC" | "NOT RUN" | "NOT VERIFIED" | "DEMO ONLY" | "FAILED";
}) {
  const toneMap: Record<typeof tier, StudioTone> = {
    VERIFIED: "teal",
    DETERMINISTIC: "lime",
    "NOT RUN": "muted",
    "NOT VERIFIED": "marigold",
    "DEMO ONLY": "tangerine",
    FAILED: "coral",
  };
  return <StatusBadge label={tier} tone={toneMap[tier]} />;
}

export function ModuleMasthead({
  moduleTag,
  accentTone = "tangerine",
  title,
  emphasis,
  subtitle,
  actions,
}: {
  moduleTag: string;
  accentTone?: StudioTone;
  title: string;
  emphasis?: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div
      className={`kss-slab tint-${accentTone} flat`}
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "flex-end",
        gap: "16px",
        padding: "22px 26px",
      }}
    >
      <div>
        <span className={`kss-badge badge-${accentTone} mono`} style={{ marginBottom: "10px" }}>
          {moduleTag}
        </span>
        <h1 style={{ fontSize: "clamp(1.75rem, 2.8vw, 2.45rem)", lineHeight: 1.04 }}>
          {title}{" "}
          {emphasis ? <span className="kss-serif-em">{emphasis}</span> : null}
        </h1>
        <p style={{ margin: "8px 0 0", fontSize: "0.94rem", color: "var(--kss-ink-soft)", maxWidth: "66ch" }}>
          {subtitle}
        </p>
      </div>
      {actions ? <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>{actions}</div> : null}
    </div>
  );
}

export function SignalBarGauge({
  label,
  value,
  max,
  color = "var(--kss-teal)",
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
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", fontSize: "0.84rem", fontWeight: 600, marginBottom: "5px" }}>
        <span>{label}</span>
        <span className="mono" style={{ color: "var(--kss-ink-soft)" }}>
          {rightText ?? `${value} (${pct}%)`}
        </span>
      </div>
      <div
        style={{
          width: "100%",
          height: "12px",
          borderRadius: "9999px",
          border: "1.5px solid var(--kss-border)",
          background: "var(--kss-surface-muted)",
          overflow: "hidden",
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          style={{
            height: "100%",
            background: color,
          }}
        />
      </div>
    </div>
  );
}

export function BenchmarkRingChart({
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
      <svg width="136" height="136" viewBox="0 0 136 136" role="img" aria-label={`${label}: ${pct}%`}>
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="var(--kss-surface-muted)"
          stroke="var(--kss-border)"
          strokeWidth="2"
        />
        <motion.circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          stroke={failed > 0 ? "var(--kss-coral)" : "var(--kss-teal)"}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          transform="rotate(-90 68 68)"
        />
        <text
          x="68"
          y="65"
          textAnchor="middle"
          fill="var(--kss-ink)"
          fontSize="24"
          fontWeight="800"
          fontFamily="Syne, sans-serif"
        >
          {pct}%
        </text>
        <text
          x="68"
          y="85"
          textAnchor="middle"
          fill="var(--kss-ink-soft)"
          fontSize="10"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {passed}/{total || 0} PASS
        </text>
      </svg>
      <div>
        <div style={{ fontWeight: 800, fontSize: "1.02rem" }}>{label}</div>
        <div className="mono" style={{ fontSize: "0.82rem", color: "var(--kss-teal)", fontWeight: 700, marginTop: "4px" }}>
          Passed assertions: {passed}
        </div>
        <div className="mono" style={{ fontSize: "0.82rem", color: failed > 0 ? "var(--kss-coral)" : "var(--kss-ink-soft)", fontWeight: 700 }}>
          Failed assertions: {failed}
        </div>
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
        borderRadius: "18px",
        border: "2px dashed var(--kss-border)",
        background: "var(--kss-surface-muted)",
        textAlign: "center",
      }}
    >
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.08rem", marginBottom: "6px" }}>
        {title}
      </div>
      <p style={{ margin: "0 auto", maxWidth: "56ch", fontSize: "0.88rem", color: "var(--kss-ink-soft)" }}>
        {description}
      </p>
      {action ? (
        <div style={{ marginTop: "16px", display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
          {action}
        </div>
      ) : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="kss-slab tint-coral flat"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap",
        padding: "14px 18px",
      }}
    >
      <div>
        <strong style={{ color: "var(--kss-coral)" }}>MSA Agent Reliability Lab Error:</strong> {message}
      </div>
      {onRetry ? (
        <button type="button" className="kss-btn" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function ToastBanner({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
          className="kss-slab tint-lime flat"
          style={{
            padding: "10px 16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            fontSize: "0.88rem",
            fontWeight: 600,
          }}
        >
          <span>{message}</span>
          <button
            type="button"
            className="kss-btn"
            onClick={onDismiss}
            style={{ minHeight: "28px", padding: "4px 10px" }}
          >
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
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
      >
        <h3 id="confirm-dialog-title" style={{ fontSize: "1.2rem", marginBottom: "8px" }}>
          {title}
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "0.88rem", color: "var(--kss-ink-soft)" }}>
          {description}
        </p>

        {requiredPhrase ? (
          <div style={{ marginBottom: "16px" }}>
            <label className="field-label" htmlFor="confirm-phrase-input">
              Type <span className="mono">{requiredPhrase}</span> to confirm
            </label>
            <input
              id="confirm-phrase-input"
              className="input mono"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requiredPhrase}
              autoFocus
            />
          </div>
        ) : null}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button type="button" className="kss-btn" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="kss-btn kss-btn-coral"
            disabled={busy || !canSubmit}
            onClick={() => onConfirm(typed)}
          >
            {busy ? "Processing..." : confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

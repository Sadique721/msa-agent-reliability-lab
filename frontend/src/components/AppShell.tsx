import { useEffect, useRef, useState, type ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";
import {
  Activity,
  Archive,
  CheckCircle2,
  Command,
  FlaskConical,
  History,
  LayoutDashboard,
  Lock,
  Menu,
  Moon,
  Settings as SettingsIcon,
  Sun,
  X,
} from "lucide-react";
import type { DatasetMode, HealthStatus, NavTab } from "../types/api";

export const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "feasibility", label: "Feasibility Lab", icon: FlaskConical },
  { id: "loops", label: "Loop Monitor", icon: Activity },
  { id: "vault", label: "Instruction Vault", icon: Lock },
  { id: "evaluations", label: "Evaluation Studio", icon: CheckCircle2 },
  { id: "history", label: "Execution History", icon: History },
  { id: "evidence", label: "Evidence Center", icon: Archive },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export function AppShell({
  activeTab,
  onSelectTab,
  mode,
  onChangeMode,
  theme,
  onToggleTheme,
  health,
  onSeedDemo,
  busy,
  children,
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mode: DatasetMode;
  onChangeMode: (m: DatasetMode) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  health: HealthStatus | null;
  onSeedDemo: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const paletteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const wasPaletteOpenRef = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (wasPaletteOpenRef.current && !paletteOpen) {
      paletteTriggerRef.current?.focus();
    }
    wasPaletteOpenRef.current = paletteOpen;
  }, [paletteOpen]);

  const filteredItems = NAV_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(paletteQuery.trim().toLowerCase())
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="kss-app">
        <a href="#main-content" className="kss-skip-link">
          Skip to MSA Agent Reliability Lab workspace
        </a>

        <div className="kss-header-wrap">
          <header className="kss-dock">
            <div className="kss-brand">
              <button
                type="button"
                className="kss-btn kss-btn-ghost kss-mobile-trigger"
                style={{ minHeight: "34px", padding: "4px 9px" }}
                onClick={() => setMobileOpen(true)}
                aria-label="Open Navigation Menu"
              >
                <Menu size={17} />
              </button>
              <span className="kss-orb" aria-hidden="true" />
              <div style={{ minWidth: 0 }}>
                <div className="kss-brand-name">
                  MSA Agent Reliability Lab
                </div>
                <div className="mono" style={{ fontSize: "0.65rem", color: "var(--kss-ink-muted)" }}>
                  {health ? `API ${health.status.toUpperCase()}` : "LOCAL"}
                </div>
              </div>
            </div>

            <nav className="kss-nav-rail" aria-label="Primary Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`kss-nav-pill ${isActive ? "active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => onSelectTab(item.id)}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="kss-nav-pill"
                        className="kss-nav-pill-bg"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      />
                    ) : null}
                    <Icon size={13} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="kss-dock-controls">
              <button
                ref={paletteTriggerRef}
                type="button"
                className="kss-btn kss-btn-ghost"
                style={{ minHeight: "32px", padding: "4px 8px" }}
                onClick={() => setPaletteOpen(true)}
                aria-label="Open Quick Command Jump"
              >
                <Command size={13} />
                <span className="mono" style={{ fontSize: "0.71rem" }}>
                  K
                </span>
              </button>

              <button
                type="button"
                className="kss-btn kss-btn-ghost"
                style={{ minHeight: "32px", padding: "4px 8px" }}
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
                <span style={{ fontSize: "0.75rem" }}>{theme === "dark" ? "Ivory" : "Dark"}</span>
              </button>

              <div
                style={{
                  display: "inline-flex",
                  padding: "2px",
                  borderRadius: "9999px",
                  border: "1.5px solid var(--kss-border)",
                  background: "var(--kss-surface-muted)",
                  gap: "2px",
                }}
                role="group"
                aria-label="Dataset Mode Switcher"
              >
                <button
                  type="button"
                  className={`kss-btn ${mode === "REAL" ? "kss-btn-teal" : "kss-btn-ghost"}`}
                  style={{ minHeight: "28px", padding: "3px 10px", borderRadius: "9999px", boxShadow: "none", border: "none" }}
                  onClick={() => onChangeMode("REAL")}
                >
                  REAL
                </button>
                <button
                  type="button"
                  className={`kss-btn ${mode === "DEMO" ? "kss-btn-marigold" : "kss-btn-ghost"}`}
                  style={{ minHeight: "28px", padding: "3px 10px", borderRadius: "9999px", boxShadow: "none", border: "none" }}
                  onClick={() => onChangeMode("DEMO")}
                >
                  DEMO
                </button>
              </div>
            </div>
          </header>
        </div>

        {mobileOpen ? (
          <>
            <div
              className="kss-drawer-backdrop"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="kss-mobile-drawer" aria-label="Mobile Navigation Drawer">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontFamily: "var(--font-display)", fontSize: "0.98rem" }}>
                  MSA Agent Reliability Lab
                </strong>
                <button
                  type="button"
                  className="kss-btn"
                  style={{ minHeight: "32px", padding: "4px 9px" }}
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close Navigation Menu"
                >
                  <X size={16} />
                </button>
              </div>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`kss-btn ${isActive ? "kss-btn-lime" : ""}`}
                    style={{ justifyContent: "flex-start" }}
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileOpen(false);
                    }}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </aside>
          </>
        ) : null}

        <main id="main-content" tabIndex={-1} className="kss-main">
          {mode === "DEMO" ? (
            <div className="kss-ticker" role="status">
              <span>
                <strong>DEMO MODE ACTIVE:</strong> Displaying isolated sample records for offline evaluation. REAL workspace data stays strictly untouched.
              </span>
              <button
                type="button"
                className="kss-btn kss-btn-marigold"
                style={{ minHeight: "32px", padding: "4px 12px" }}
                disabled={busy}
                onClick={onSeedDemo}
              >
                Populate / Refresh Demo Data
              </button>
            </div>
          ) : null}

          <motion.div
            key={activeTab}
            initial={{ opacity: 0.92, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            style={{ display: "flex", flexDirection: "column", gap: "18px" }}
          >
            {children}
          </motion.div>
        </main>

        <footer className="kss-footer" aria-label="Primary Footer">
          <div className="kss-footer-inner">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
              <span className="kss-orb" style={{ width: "22px", height: "22px" }} aria-hidden="true" />
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontFamily: "var(--font-display)", fontSize: "0.86rem" }}>
                  MSA Agent Reliability Lab
                </strong>
                <div style={{ fontSize: "0.74rem", color: "var(--kss-ink-soft)" }}>
                  Don&apos;t Trust AI Promises. Measure AI Behaviour.
                </div>
              </div>
            </div>
            <div
              className="mono"
              style={{
                fontSize: "0.72rem",
                color: "var(--kss-ink-muted)",
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <span>MSA Agent Reliability Lab</span>
              <span>•</span>
              <span>MODE: {mode}</span>
              <span>•</span>
              <span>{health ? `API ${health.status.toUpperCase()}` : "LOCAL"}</span>
            </div>
          </div>
        </footer>

        {paletteOpen ? (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Quick Navigation Command Palette">
            <div className="modal-panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.02rem" }}>
                  MSA Agent Reliability Lab
                </strong>
                <button type="button" className="kss-btn" onClick={() => setPaletteOpen(false)}>
                  Close
                </button>
              </div>
              <input
                className="input"
                placeholder="Jump to MSA Agent Reliability Lab module..."
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                autoFocus
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "12px" }}>
                {filteredItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`kss-btn ${activeTab === item.id ? "kss-btn-lime" : ""}`}
                      style={{ justifyContent: "flex-start" }}
                      onClick={() => {
                        onSelectTab(item.id);
                        setPaletteOpen(false);
                        setPaletteQuery("");
                      }}
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </MotionConfig>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";
import {
  Activity,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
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
import { StatusBadge } from "./ObservatoryUi";
import type { DatasetMode, HealthStatus, NavTab } from "../types/api";

interface NavGroup {
  groupLabel: string;
  items: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }>;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    groupLabel: "Observatory",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "history", label: "Execution History", icon: History },
    ],
  },
  {
    groupLabel: "Guardrails & Governance",
    items: [
      { id: "feasibility", label: "Feasibility Lab", icon: FlaskConical },
      { id: "loops", label: "Loop Monitor", icon: Activity },
      { id: "vault", label: "Instruction Vault", icon: Lock },
    ],
  },
  {
    groupLabel: "Verification & Audit",
    items: [
      { id: "evaluations", label: "Evaluation Studio", icon: CheckCircle2 },
      { id: "evidence", label: "Evidence Center", icon: Archive },
    ],
  },
  {
    groupLabel: "System",
    items: [{ id: "settings", label: "Settings", icon: SettingsIcon }],
  },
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
  const [collapsed, setCollapsed] = useState(false);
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

  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const filteredItems = allItems.filter((item) =>
    item.label.toLowerCase().includes(paletteQuery.trim().toLowerCase())
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={`obs-shell ${collapsed ? "collapsed" : ""}`}>
        <a href="#main-content" className="obs-skip-link">
          Skip to observatory workspace
        </a>
        {mobileOpen ? (
          <div
            className="obs-drawer-backdrop"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        ) : null}
        <aside
          className={`obs-sidebar ${mobileOpen ? "mobile-open" : ""}`}
          aria-label="Primary Navigation Sidebar"
        >
          <div className="obs-brand">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
              <div className="obs-brand-mark" aria-hidden="true">
                P
              </div>
              {!collapsed ? (
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "0.96rem" }}>
                    Prism Observatory
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                    MSA Reliability Lab
                  </div>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => (mobileOpen ? setMobileOpen(false) : setCollapsed((c) => !c))}
              aria-label={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              style={{ minHeight: "32px", padding: "4px 8px" }}
            >
              {mobileOpen ? <X size={16} /> : collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>

          <nav aria-label="Primary Navigation" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {NAV_GROUPS.map((group) => (
              <div key={group.groupLabel}>
                {!collapsed ? <div className="obs-nav-group-label">{group.groupLabel}</div> : null}
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`obs-nav-btn ${isActive ? "active" : ""}`}
                        aria-current={isActive ? "page" : undefined}
                        title={item.label}
                        onClick={() => {
                          onSelectTab(item.id);
                          setMobileOpen(false);
                        }}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="prism-active-nav"
                            className="obs-nav-active-pill"
                            transition={{ type: "spring", stiffness: 360, damping: 30 }}
                          />
                        ) : null}
                        <Icon size={17} />
                        {!collapsed ? <span>{item.label}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {!collapsed ? (
            <div
              style={{
                marginTop: "auto",
                padding: "12px",
                borderRadius: "10px",
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
                fontSize: "0.74rem",
                color: "var(--text-secondary)",
              }}
            >
              <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: "4px" }}>
                Local-First Engine
              </div>
              <div className="mono">
                DB: {health?.database_connected ? "SQLite WAL OK" : "Checking..."}
              </div>
              <div className="mono">
                Target: {health?.ollama_configured_url ?? "127.0.0.1:11435"}
              </div>
            </div>
          ) : null}
        </aside>

        <div className="obs-workspace">
          <header className="obs-topbar">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn mobile-menu-btn"
                onClick={() => setMobileOpen(true)}
                aria-label="Open Navigation Menu"
              >
                <Menu size={17} />
              </button>
              <span style={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.05rem" }}>
                MSA Agent Reliability Lab
              </span>
              <StatusBadge
                label={mode === "DEMO" ? "DEMO DATASET" : "REAL DATASET"}
                tone={mode === "DEMO" ? "amber" : "teal"}
              />
              {health ? (
                <StatusBadge label={`API ${health.status.toUpperCase()}`} tone="violet" />
              ) : null}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <button
                ref={paletteTriggerRef}
                type="button"
                className="btn btn-ghost"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open Quick Command Jump"
              >
                <Command size={15} />
                <span className="mono" style={{ fontSize: "0.76rem" }}>
                  Ctrl+K
                </span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === "dark" ? "Light" : "Dark"}</span>
              </button>

              <div
                style={{
                  display: "inline-flex",
                  padding: "3px",
                  borderRadius: "8px",
                  background: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                  gap: "4px",
                }}
                role="group"
                aria-label="Dataset Mode Switcher"
              >
                <button
                  type="button"
                  className={`btn ${mode === "REAL" ? "btn-prism" : "btn-ghost"}`}
                  style={{ minHeight: "30px", padding: "4px 12px" }}
                  onClick={() => onChangeMode("REAL")}
                >
                  REAL
                </button>
                <button
                  type="button"
                  className={`btn ${mode === "DEMO" ? "btn-prism" : "btn-ghost"}`}
                  style={{ minHeight: "30px", padding: "4px 12px" }}
                  onClick={() => onChangeMode("DEMO")}
                >
                  DEMO
                </button>
              </div>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className="obs-main">
            {mode === "DEMO" ? (
              <div
                role="status"
                style={{
                  background: "var(--accent-amber-dim)",
                  border: "1px solid rgba(255, 198, 109, 0.38)",
                  borderRadius: "12px",
                  padding: "12px 16px",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "0.86rem",
                }}
              >
                <span>
                  <strong style={{ color: "var(--accent-amber)" }}>DEMO MODE ACTIVE:</strong> Displaying isolated
                  sample records for offline evaluation. REAL workspace data remains strictly isolated.
                </span>
                <button type="button" className="btn" disabled={busy} onClick={onSeedDemo}>
                  Populate / Refresh Demo Data
                </button>
              </div>
            ) : null}

            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </main>
        </div>

        {paletteOpen ? (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Quick Navigation Command Palette">
            <div className="modal-panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <strong>Quick Observatory Navigation</strong>
                <button type="button" className="btn btn-ghost" onClick={() => setPaletteOpen(false)}>
                  Close
                </button>
              </div>
              <input
                className="input"
                placeholder="Jump to view..."
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                autoFocus
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "12px" }}>
                {filteredItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="btn"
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

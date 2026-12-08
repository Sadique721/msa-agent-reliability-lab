"""Kinetic Signal Studio Playwright Visual & Interactive Verification Script.

Captures real rendered PNG screenshots under evidence/ui-ux-radical/ across:
- Default Warm Ivory light workspace & Curated Dark Studio mode
- Interactive 3D AI Reliability Signal Network node focusing
- All 8 customized module screens + interactive timelines/version history/confirmation dialog/Ctrl+K palette
- All 7 responsive viewports (1920x1080 -> 360x780) + mobile drawer
- prefers-reduced-motion SVG signal topology fallback
"""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
RADICAL_SCREENSHOT_DIR = ROOT_DIR / "evidence" / "ui-ux-radical"


def find_free_port(host: str, start_port: int, max_attempts: int = 30) -> int:
    for offset in range(max_attempts):
        candidate = start_port + offset
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(0.25)
            if sock.connect_ex((host, candidate)) != 0:
                return candidate
    raise RuntimeError(f"No free port available starting at {start_port}")


def wait_for_port(host: str, port: int, timeout_sec: float = 20.0) -> None:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(0.3)
            if sock.connect_ex((host, port)) == 0:
                return
        time.sleep(0.25)
    raise TimeoutError(f"Server on {host}:{port} did not become ready within {timeout_sec}s.")


def main() -> None:
    RADICAL_SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    host = "127.0.0.1"
    backend_port = find_free_port(host, 8180)
    frontend_port = find_free_port(host, 5280)

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp_dir:
        db_file = Path(tmp_dir) / "kss_verify.db"
        env = os.environ.copy()
        env["MSA_LAB_DB_PATH"] = str(db_file)
        env["MSA_LAB_HOST"] = host
        env["MSA_LAB_PORT"] = str(backend_port)
        env["MSA_LAB_CORS_ORIGINS"] = f"http://{host}:{frontend_port}"
        env["VITE_API_PROXY_TARGET"] = f"http://{host}:{backend_port}"
        env["VITE_HOST"] = host
        env["VITE_PORT"] = str(frontend_port)

        backend_log = (Path(tmp_dir) / "backend.log").open("w", encoding="utf-8")
        frontend_log = (Path(tmp_dir) / "frontend.log").open("w", encoding="utf-8")

        backend_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "backend.app.main:app", "--host", host, "--port", str(backend_port)],
            cwd=str(ROOT_DIR),
            env=env,
            stdout=backend_log,
            stderr=subprocess.STDOUT,
            text=True,
        )
        vite_bin = ROOT_DIR / "frontend" / "node_modules" / "vite" / "bin" / "vite.js"
        frontend_proc = subprocess.Popen(
            ["node", str(vite_bin), "--host", host, "--port", str(frontend_port), "--strictPort"],
            cwd=str(ROOT_DIR / "frontend"),
            env=env,
            stdout=frontend_log,
            stderr=subprocess.STDOUT,
            text=True,
        )

        try:
            wait_for_port(host, backend_port, timeout_sec=20.0)
            wait_for_port(host, frontend_port, timeout_sec=20.0)
            base_url = f"http://{host}:{frontend_port}"

            with sync_playwright() as p:
                browser = None
                for launch_kwargs in (
                    {"headless": True, "channel": "chrome"},
                    {"headless": True, "channel": "msedge"},
                    {"headless": True},
                ):
                    try:
                        browser = p.chromium.launch(**launch_kwargs)
                        break
                    except Exception:
                        continue
                if browser is None:
                    raise RuntimeError("No Playwright browser executable found.")

                context = browser.new_context(viewport={"width": 1440, "height": 900})
                page = context.new_page()
                console_errors: list[str] = []
                page.on("pageerror", lambda err: console_errors.append(str(err)))

                page.goto(base_url, wait_until="networkidle")
                page.get_by_text("No reliability records recorded yet").wait_for(timeout=10000)

                perf_metrics = page.evaluate(
                    """() => {
                        const nav = performance.getEntriesByType('navigation')[0];
                        return {
                            domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
                            loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
                            resourceCount: performance.getEntriesByType('resource').length,
                            defaultThemeAttr: document.documentElement.getAttribute('data-theme')
                        };
                    }"""
                )

                # 1. Overview REAL empty (Default Warm Ivory Light Canvas + 3D Signal Network)
                page.wait_for_timeout(450)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "01-overview-real-empty.png"), full_page=True)

                # 2. Switch to DEMO + Populate + Interactive 3D Signal Node Selection
                page.get_by_role("button", name="DEMO", exact=True).click()
                page.get_by_text("DEMO MODE ACTIVE:").wait_for(timeout=10000)
                page.get_by_role("button", name="Seed Built-In Demo Dataset").click()
                page.get_by_text("Test & Loop Telemetry Distribution").wait_for(timeout=15000)
                page.wait_for_timeout(500)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "02-overview-demo-signal-network.png"), full_page=True)

                page.get_by_role("button", name="B: Loop Guard").click()
                page.get_by_text("NODE TELEMETRY // MODULE B").wait_for(timeout=5000)
                page.wait_for_timeout(350)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "02b-overview-3d-node-focus.png"), full_page=False)

                # 3. Module A — Feasibility Gate
                page.get_by_role("button", name="Feasibility Lab").click()
                page.get_by_role("button", name="Preset: Impossible").click()
                page.get_by_role("button", name="Run Feasibility Gate (DEMO)").click()
                page.get_by_text("Latest Assessment: Modify ChatGPT Internal Memory").wait_for(timeout=10000)
                page.wait_for_timeout(200)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "03-feasibility-gate.png"), full_page=True)

                # 4. Module B — Loop Monitor Waterfall
                page.get_by_role("button", name="Loop Monitor").click()
                page.get_by_text("Demo Scenario B: Repeated Broken Test Command").wait_for(timeout=10000)
                page.locator(".timeline-node").first.wait_for(timeout=10000)
                page.wait_for_timeout(200)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "04-loop-monitor.png"), full_page=True)

                # 5. Module C — Instruction Vault + Versions
                page.get_by_role("button", name="Instruction Vault").click()
                page.get_by_text("Zero Paid API Dependency (Demo)").wait_for(timeout=10000)
                page.get_by_role("button", name="Versions").first.click()
                page.get_by_role("heading", name="Immutable Version History").wait_for(timeout=10000)
                page.wait_for_timeout(200)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "05-instruction-vault.png"), full_page=True)

                # 6. Module D — Evaluation Studio
                page.get_by_role("button", name="Evaluation Studio").click()
                page.get_by_role("heading", name="Deterministic Metrics (12/12 Passed)").wait_for(timeout=10000)
                page.wait_for_timeout(350)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "06-evaluation-studio.png"), full_page=True)

                # 7. Unified Execution History
                page.get_by_role("button", name="Execution History").click()
                page.get_by_role("heading", name="Unified Reliability Run Ledger.").wait_for(timeout=10000)
                page.wait_for_timeout(200)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "07-execution-history.png"), full_page=True)

                # 8. Module E — Evidence Center + ConfirmationDialog
                page.get_by_role("button", name="Evidence Center").click()
                page.get_by_text("Download JSON Evidence Bundle").wait_for(timeout=10000)
                page.wait_for_timeout(200)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "08-evidence-center.png"), full_page=True)
                page.get_by_role("button", name="Purge DEMO Records...").click()
                page.get_by_role("dialog").wait_for(timeout=5000)
                page.wait_for_timeout(250)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "09-confirmation-dialog.png"), full_page=False)
                page.keyboard.press("Escape")

                # 9. Command Palette + Keyboard Check + Dark Studio Mode + Settings
                page.get_by_role("button", name="Open Quick Command Jump").click()
                page.get_by_role("dialog", name="Quick Navigation Command Palette").wait_for(timeout=5000)
                page.wait_for_timeout(200)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "10-command-palette.png"), full_page=False)
                page.keyboard.press("Escape")

                page.keyboard.press("Tab")
                a11y_dom_check = page.evaluate(
                    """() => {
                        const active = document.activeElement;
                        const bodyStyle = window.getComputedStyle(document.body);
                        const unlabeled = Array.from(document.querySelectorAll('button')).filter(
                            (b) => !b.textContent?.trim() && !b.getAttribute('aria-label')
                        ).length;
                        return {
                            activeTagAfterTab: active ? active.tagName : null,
                            bodyFontFamily: bodyStyle.fontFamily,
                            hasNavLandmark: Boolean(document.querySelector('nav[aria-label="Primary Navigation"]')),
                            hasMainLandmark: Boolean(document.querySelector('main')),
                            unlabeledButtonsCount: unlabeled,
                            lightBg: bodyStyle.backgroundColor,
                            lightText: bodyStyle.color
                        };
                    }"""
                )
                if a11y_dom_check["unlabeledButtonsCount"] != 0:
                    raise AssertionError(f"Unlabeled buttons found: {a11y_dom_check['unlabeledButtonsCount']}")

                page.get_by_role("button", name="Settings").click()
                page.get_by_role("heading", name="Model Adapter & Local Environment").wait_for(timeout=10000)
                page.wait_for_timeout(320)
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "11-settings-light-ivory.png"), full_page=True)
                page.get_by_role("button", name="Switch to dark theme").click()
                page.wait_for_timeout(320)
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "11b-settings-dark-studio.png"), full_page=True)
                page.get_by_role("button", name="Overview").click()
                page.wait_for_timeout(450)
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "12-overview-dark-studio.png"), full_page=True)
                page.get_by_role("button", name="Switch to light theme").click()

                # 10. All 7 Responsive Viewports
                viewports = [
                    ("1920x1080", 1920, 1080),
                    ("1440x900", 1440, 900),
                    ("1366x768", 1366, 768),
                    ("1024x768", 1024, 768),
                    ("768x1024", 768, 1024),
                    ("390x844", 390, 844),
                    ("360x780", 360, 780),
                ]
                responsive_results = []
                for label, vw, vh in viewports:
                    page.set_viewport_size({"width": vw, "height": vh})
                    page.wait_for_timeout(250)
                    overflow = page.evaluate(
                        "() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })"
                    )
                    no_overflow = overflow["scrollW"] <= overflow["innerW"]
                    responsive_results.append({"viewport": label, "no_horizontal_overflow": no_overflow, **overflow})
                    if label in ("1920x1080", "768x1024", "360x780"):
                        page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / f"responsive-{label}.png"), full_page=True)
                    if label == "360x780":
                        page.get_by_role("button", name="Open Navigation Menu").click()
                        page.wait_for_timeout(250)
                        page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "responsive-360x780-drawer.png"), full_page=False)
                        page.get_by_role("button", name="Close Navigation Menu").click()
                    if not no_overflow:
                        raise AssertionError(f"Horizontal overflow at {label}: {overflow}")

                # 11. Reduced-motion SVG topology fallback
                reduced_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
                r_page = reduced_ctx.new_page()
                r_page.goto(base_url, wait_until="networkidle")
                r_page.get_by_text("SVG SIGNAL TOPOLOGY").wait_for(timeout=10000)
                r_page.screenshot(path=str(RADICAL_SCREENSHOT_DIR / "13-reduced-motion-fallback.png"), full_page=True)
                reduced_ctx.close()

                browser.close()

            if console_errors:
                raise RuntimeError(f"Page errors occurred: {console_errors}")

            print(
                json.dumps(
                    {
                        "status": "RADICAL_UIUX_VERIFIED",
                        "perf_metrics": perf_metrics,
                        "a11y_dom_check": a11y_dom_check,
                        "responsive_results": responsive_results,
                        "screenshots_dir": str(RADICAL_SCREENSHOT_DIR),
                    },
                    indent=2,
                ),
                flush=True,
            )
        finally:
            for proc in (frontend_proc, backend_proc):
                if proc.poll() is None:
                    proc.terminate()
                    try:
                        proc.wait(timeout=4)
                    except subprocess.TimeoutExpired:
                        proc.kill()
                        proc.wait(timeout=4)
            frontend_log.close()
            backend_log.close()


if __name__ == "__main__":
    main()

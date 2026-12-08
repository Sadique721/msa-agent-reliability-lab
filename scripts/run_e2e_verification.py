"""Full-stack live E2E Playwright verifier & screenshot generator.

Starts isolated FastAPI + Vite dev servers on dynamically allocated free ports
(without ever touching pre-existing port listeners), runs real browser flows
across all core modules, captures authentic PNG screenshots, and terminates only
its own child PIDs on exit.
"""

from __future__ import annotations

import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
SCREENSHOT_DIR = ROOT_DIR / "evidence" / "screenshots"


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
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    host = "127.0.0.1"
    backend_port = find_free_port(host, 8100)
    frontend_port = find_free_port(host, 5200)

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp_dir:
        db_file = Path(tmp_dir) / "e2e_lab.db"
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
                    raise RuntimeError("No Playwright-compatible Chromium/Chrome/Edge browser executable found.")
                page = browser.new_page(viewport={"width": 1440, "height": 900})
                page.goto(base_url, wait_until="networkidle")

                # 1. Verify empty REAL Overview loads cleanly without fake metrics.
                page.get_by_text("No reliability records recorded yet").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "01-overview-real-empty.png"), full_page=True)

                # 2. Switch to DEMO mode & populate isolated DEMO dataset.
                page.get_by_role("button", name="DEMO", exact=True).click()
                page.get_by_text("DEMO MODE ACTIVE:").wait_for(timeout=10000)
                page.get_by_role("button", name="Seed Built-In Demo Dataset").click()
                page.get_by_text("Test & Loop Telemetry Distribution").wait_for(timeout=15000)
                page.screenshot(path=str(SCREENSHOT_DIR / "02-overview-demo-populated.png"), full_page=True)

                # 3. Feasibility Lab interactive test (Preset: Impossible)
                page.get_by_role("button", name="Feasibility Lab").click()
                page.get_by_role("button", name="Preset: Impossible").click()
                page.get_by_role("button", name="Run Feasibility Gate (DEMO)").click()
                page.get_by_text("Latest Assessment: Modify ChatGPT Internal Memory").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "03-feasibility-gate.png"), full_page=True)

                # 4. Loop Monitor
                page.get_by_role("button", name="Loop Monitor").click()
                page.get_by_text("Demo Scenario B: Repeated Broken Test Command").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "04-loop-monitor.png"), full_page=True)

                # 5. Instruction Vault
                page.get_by_role("button", name="Instruction Vault").click()
                page.get_by_text("Zero Paid API Dependency (Demo)").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "05-instruction-vault.png"), full_page=True)

                # 6. Evaluation Studio
                page.get_by_role("button", name="Evaluation Studio").click()
                page.get_by_role("heading", name="Deterministic Metrics (12/12 Passed)").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "06-evaluation-studio.png"), full_page=True)

                # 7. Evidence Center
                page.get_by_role("button", name="Evidence Center").click()
                page.get_by_text("Download JSON Evidence Bundle").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "07-evidence-center.png"), full_page=True)

                # 8. Settings
                page.get_by_role("button", name="Settings").click()
                page.get_by_role("heading", name="Model Adapter & Local Environment").wait_for(timeout=10000)
                page.screenshot(path=str(SCREENSHOT_DIR / "08-settings.png"), full_page=True)

                browser.close()

            print("E2E_PLAYWRIGHT_PASSED: All 8 dashboard flows verified and screenshots captured.", flush=True)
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

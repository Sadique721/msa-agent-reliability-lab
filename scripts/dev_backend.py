"""Non-destructive local backend launcher that increments to the next free port."""

from __future__ import annotations

import os
import socket
import sys
from pathlib import Path

import uvicorn

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))


def find_free_port(host: str, start_port: int, max_attempts: int = 20) -> int:
    """Probe consecutive ports non-destructively without touching existing listeners."""
    for offset in range(max_attempts):
        candidate = start_port + offset
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(0.3)
            if sock.connect_ex((host, candidate)) != 0:
                return candidate
    raise RuntimeError(f"No free port found in range {start_port}..{start_port + max_attempts - 1}")


def main() -> None:
    host = os.environ.get("MSA_LAB_HOST", "127.0.0.1")
    desired_port = int(os.environ.get("MSA_LAB_PORT", "8000"))
    selected_port = find_free_port(host, desired_port)
    if selected_port != desired_port:
        print(
            f"[port-policy] Port {desired_port} is busy; leaving existing process untouched and using {selected_port}."
        )
    uvicorn.run("backend.app.main:app", host=host, port=selected_port, reload=False)


if __name__ == "__main__":
    main()

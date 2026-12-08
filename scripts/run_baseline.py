"""Reproducible CLI runner that generates the deterministic baseline and Markdown evidence report."""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app.persistence.database import build_engine  # noqa: E402
from backend.app.persistence.migrator import run_migrations  # noqa: E402
from backend.app.reliability.evaluator import ReliabilityEvaluationService  # noqa: E402
from backend.app.schemas.instruction import DatasetMode  # noqa: E402
from backend.app.schemas.reliability import EvaluationRunRequest  # noqa: E402
from backend.app.services.evidence_service import EvidenceCenterService  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_file = Path(tmp) / "baseline.db"
        engine = build_engine(f"sqlite:///{db_file.as_posix()}")
        run_migrations(engine)
        SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

        with SessionLocal() as db:
            eval_svc = ReliabilityEvaluationService(db)
            run = eval_svc.run_suite(
                EvaluationRunRequest(
                    suite_name="deterministic-baseline-v0.1",
                    model_name="deterministic-engine",
                    provider_mode="DETERMINISTIC",
                    repeat_count=1,
                    use_optional_llm_judge=False,
                    dataset_mode=DatasetMode.REAL,
                )
            )
            evidence_svc = EvidenceCenterService(db)
            md_report = evidence_svc.export_markdown("REAL")

        engine.dispose()

    baseline_path = ROOT_DIR / "evaluations" / "baselines" / "deterministic_baseline_v0.1.json"
    baseline_path.parent.mkdir(parents=True, exist_ok=True)
    baseline_path.write_text(json.dumps(run.model_dump(), indent=2), encoding="utf-8")

    report_path = ROOT_DIR / "evaluations" / "reports" / "latest_deterministic_report.md"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(md_report, encoding="utf-8")

    print(
        f"Generated baseline {run.passed_cases}/{run.total_cases} passed -> {baseline_path} & {report_path}"
    )


if __name__ == "__main__":
    main()

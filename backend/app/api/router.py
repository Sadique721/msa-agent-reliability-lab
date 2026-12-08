"""Top-level API v1 router aggregation."""

from fastapi import APIRouter

from backend.app.api.v1.evaluations import router as evaluations_router
from backend.app.api.v1.evidence import router as evidence_router
from backend.app.api.v1.feasibility import router as feasibility_router
from backend.app.api.v1.health import router as health_router
from backend.app.api.v1.instructions import router as instructions_router
from backend.app.api.v1.loops import router as loops_router

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(health_router)
api_v1_router.include_router(instructions_router)
api_v1_router.include_router(feasibility_router)
api_v1_router.include_router(loops_router)
api_v1_router.include_router(evaluations_router)
api_v1_router.include_router(evidence_router)

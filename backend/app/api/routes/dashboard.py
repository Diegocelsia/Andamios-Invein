from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.domain import DashboardSnapshot
from app.schemas.auth import AuthenticatedUser
from app.services.auth import require_permission
from app.services.bootstrap import get_dashboard_snapshot

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardSnapshot)
def dashboard_snapshot(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "read")),
) -> DashboardSnapshot:
    return get_dashboard_snapshot(db)
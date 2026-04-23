from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import FinanceSnapshot
from app.services.auth import require_permission
from app.services.bootstrap import get_finance_snapshot

router = APIRouter(prefix="/finance", tags=["finance"])


@router.get("/snapshot", response_model=FinanceSnapshot)
def finance_snapshot(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("finance", "read")),
) -> FinanceSnapshot:
    return get_finance_snapshot(db)
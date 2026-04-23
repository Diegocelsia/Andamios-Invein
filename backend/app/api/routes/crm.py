from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import CustomerOverview
from app.services.auth import require_permission
from app.services.bootstrap import get_customers

router = APIRouter(prefix="/crm", tags=["crm"])


@router.get("/customers", response_model=list[CustomerOverview])
def list_customers(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("crm", "read")),
) -> list[CustomerOverview]:
    return get_customers(db)
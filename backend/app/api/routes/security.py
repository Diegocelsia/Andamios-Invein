from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import AuditEvent, RoleDefinition
from app.services.auth import require_permission
from app.services.bootstrap import get_audit_events, get_roles

router = APIRouter(prefix="/security", tags=["security"])


@router.get("/roles", response_model=list[RoleDefinition])
def list_roles(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("security", "read")),
) -> list[RoleDefinition]:
    return get_roles(db)


@router.get("/audit-events", response_model=list[AuditEvent])
def audit_events(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("security", "read")),
) -> list[AuditEvent]:
    return get_audit_events(db)
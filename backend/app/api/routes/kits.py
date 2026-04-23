from fastapi import APIRouter, Body, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import KitDefinition, KitReservationRequest, KitReservationResult
from app.services.auth import require_permission
from app.services.bootstrap import get_kit_definitions, reserve_kit

router = APIRouter(prefix="/kits", tags=["kits"])


@router.get("", response_model=list[KitDefinition])
def list_kits(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "read")),
) -> list[KitDefinition]:
    return get_kit_definitions(db)


@router.post("/{code}/reserve", response_model=KitReservationResult)
def reserve_kit_route(
    code: str,
    payload: KitReservationRequest | None = Body(default=None),
    db: Session = Depends(get_db),
    current_user: AuthenticatedUser = Depends(require_permission("inventory", "dispatch")),
) -> KitReservationResult:
    return reserve_kit(
        db,
        code,
        actor=current_user.username,
        contract_payload=payload.contract if payload else None,
    )
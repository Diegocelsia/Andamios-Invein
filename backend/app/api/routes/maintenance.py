from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import MaintenanceRecordCreate, MaintenanceRecordDetail, MaintenanceRelease
from app.services.auth import require_permission
from app.services.bootstrap import create_maintenance_record, get_maintenance_records, release_maintenance_record

router = APIRouter(prefix="/maintenance", tags=["maintenance"])


@router.get("/records", response_model=list[MaintenanceRecordDetail])
def maintenance_records(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("maintenance", "read")),
) -> list[MaintenanceRecordDetail]:
    return get_maintenance_records(db)


@router.post("/records", response_model=MaintenanceRecordDetail, status_code=status.HTTP_201_CREATED)
def create_maintenance_record_route(
    payload: MaintenanceRecordCreate,
    db: Session = Depends(get_db),
    current_user: AuthenticatedUser = Depends(require_permission("maintenance", "write")),
) -> MaintenanceRecordDetail:
    return create_maintenance_record(db, payload, actor=current_user.username)


@router.patch("/records/{work_order}/release", response_model=MaintenanceRecordDetail)
def release_maintenance_record_route(
    work_order: str,
    payload: MaintenanceRelease,
    db: Session = Depends(get_db),
    current_user: AuthenticatedUser = Depends(require_permission("maintenance", "write")),
) -> MaintenanceRecordDetail:
    return release_maintenance_record(db, work_order, payload, actor=current_user.username)
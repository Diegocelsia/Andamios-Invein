from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import InventoryComponentSummary, InventoryItem, InventoryItemCreate, InventoryItemUpdate, InventorySummary
from app.services.auth import require_permission
from app.services.bootstrap import (
    create_inventory_item,
    get_inventory_component_summary,
    get_inventory_items,
    get_inventory_summary,
    update_inventory_item,
)

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("/summary", response_model=InventorySummary)
def inventory_summary(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "read")),
) -> InventorySummary:
    return get_inventory_summary(db)


@router.get("/items", response_model=list[InventoryItem])
def inventory_items(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "read")),
) -> list[InventoryItem]:
    return get_inventory_items(db)


@router.get("/components", response_model=list[InventoryComponentSummary])
def inventory_components(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "read")),
) -> list[InventoryComponentSummary]:
    return get_inventory_component_summary(db)


@router.post("/items", response_model=InventoryItem, status_code=status.HTTP_201_CREATED)
def create_item(
    payload: InventoryItemCreate,
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "write")),
) -> InventoryItem:
    return create_inventory_item(
        db,
        sku=payload.sku,
        serial=payload.serial,
        category=payload.category.value,
        description=payload.description,
        status_value=payload.status.value,
        location=payload.location.value,
        current_jobsite=payload.current_jobsite,
        last_inspection_at=payload.last_inspection_at,
    )


@router.patch("/items/{serial}", response_model=InventoryItem)
def update_item(
    serial: str,
    payload: InventoryItemUpdate,
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("inventory", "write")),
) -> InventoryItem:
    return update_inventory_item(
        db,
        serial=serial,
        status_value=payload.status.value,
        location=payload.location.value,
        current_jobsite=payload.current_jobsite,
        last_inspection_at=payload.last_inspection_at,
    )
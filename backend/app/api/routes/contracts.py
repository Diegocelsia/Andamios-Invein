from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas.auth import AuthenticatedUser
from app.schemas.domain import ContractCreate, ContractOverview, ContractUpdate
from app.services.auth import require_permission
from app.services.bootstrap import create_contract, get_contracts, update_contract_status

router = APIRouter(prefix="/contracts", tags=["contracts"])


@router.get("", response_model=list[ContractOverview])
def list_contracts(
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("contracts", "read")),
) -> list[ContractOverview]:
    return get_contracts(db)


@router.post("", response_model=ContractOverview, status_code=status.HTTP_201_CREATED)
def create_contract_route(
    payload: ContractCreate,
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("contracts", "write")),
) -> ContractOverview:
    return create_contract(
        db,
        contract_number=payload.contract_number,
        customer_name=payload.customer_name,
        jobsite_name=payload.jobsite_name,
        billing_model=payload.billing_model,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status_value=payload.status,
        monthly_value=payload.monthly_value,
        deposit_value=payload.deposit_value,
    )


@router.patch("/{contract_number}", response_model=ContractOverview)
def update_contract_route(
    contract_number: str,
    payload: ContractUpdate,
    db: Session = Depends(get_db),
    _: AuthenticatedUser = Depends(require_permission("contracts", "write")),
) -> ContractOverview:
    return update_contract_status(
        db,
        contract_number=contract_number,
        status_value=payload.status.value,
    )
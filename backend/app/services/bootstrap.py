from collections import Counter
from datetime import date, datetime

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.models.domain import (
    AuditEventModel,
    ContractOverviewModel,
    CustomerOverviewModel,
    FinanceSnapshotModel,
    InventoryItemModel,
    KitComponentModel,
    KitDefinitionModel,
    MaintenanceRecordModel,
    RoleDefinitionModel,
    UserModel,
)
from app.core.security import hash_password
from app.schemas.domain import (
    AuditEvent,
    ContractCreate,
    ContractOverview,
    CustomerOverview,
    DashboardMetric,
    DashboardModuleCard,
    DashboardSnapshot,
    DashboardTimelineItem,
    FinanceSnapshot,
    InventoryComponentSummary,
    InventoryItem,
    InventorySummary,
    KitComponent,
    KitDefinition,
    KitReservationResult,
    MaintenanceRecordCreate,
    MaintenanceRecordDetail,
    MaintenanceRelease,
    MaintenanceRecord,
    RoleDefinition,
)


INVENTORY_BASELINE = [
    {"sku": "RL-V1000", "prefix": "V10", "description": "Ringlock vertical 1.0m", "category": "vertical", "quantity": 184},
    {"sku": "RL-V2000", "prefix": "V20", "description": "Ringlock vertical 2.0m", "category": "vertical", "quantity": 376},
    {"sku": "RL-L2072", "prefix": "L2072", "description": "Ringlock ledger 2072", "category": "horizontal", "quantity": 380},
    {"sku": "RL-L3072", "prefix": "L3072", "description": "Ringlock ledger 3072", "category": "horizontal", "quantity": 130},
    {"sku": "RL-L1088", "prefix": "L1088", "description": "Ringlock ledger 1088", "category": "horizontal", "quantity": 172},
    {"sku": "RL-L0732", "prefix": "L0732", "description": "Ringlock ledger 732", "category": "horizontal", "quantity": 280},
    {"sku": "RL-L1572", "prefix": "L1572", "description": "Ringlock ledger 1572", "category": "horizontal", "quantity": 260},
    {"sku": "RL-D1572X2000", "prefix": "D1572", "description": "Diagonal 1572x2000", "category": "diagonal", "quantity": 124},
    {"sku": "RL-D3072X2000", "prefix": "D3072", "description": "Diagonal 3072x2000", "category": "diagonal", "quantity": 64},
    {"sku": "RL-D1088X2000", "prefix": "D1088", "description": "Diagonal 1088x2000", "category": "diagonal", "quantity": 90},
    {"sku": "RL-D0732X2000", "prefix": "D0732", "description": "Diagonal 732x2000", "category": "diagonal", "quantity": 52},
    {"sku": "RL-D2072X2000", "prefix": "D2072", "description": "Diagonal 2072x2000", "category": "diagonal", "quantity": 176},
    {"sku": "RL-BC330", "prefix": "BC330", "description": "Base collar 330", "category": "accessory", "quantity": 120},
    {"sku": "RL-SJB", "prefix": "SJB", "description": "Solid screw jack base", "category": "accessory", "quantity": 128},
    {"sku": "RL-SP2072", "prefix": "SP2072", "description": "Scaffold plank 2072", "category": "platform", "quantity": 68},
    {"sku": "RL-SP3072", "prefix": "SP3072", "description": "Scaffold plank 3072", "category": "platform", "quantity": 26},
    {"sku": "RL-SP1572", "prefix": "SP1572", "description": "Scaffold plank 1572", "category": "platform", "quantity": 48},
    {"sku": "RL-ALUP2072", "prefix": "ALUP2072", "description": "Alu scaffold plank 2072", "category": "platform", "quantity": 36},
    {"sku": "RL-ALUP3072", "prefix": "ALUP3072", "description": "Alu scaffold plank 3072", "category": "platform", "quantity": 14},
    {"sku": "RL-ALUP1572", "prefix": "ALUP1572", "description": "Alu scaffold plank 1572", "category": "platform", "quantity": 24},
    {"sku": "RL-STB2072", "prefix": "STB2072", "description": "Steel toe board 2072", "category": "accessory", "quantity": 28},
    {"sku": "RL-STB3072", "prefix": "STB3072", "description": "Steel toe board 3072", "category": "accessory", "quantity": 10},
    {"sku": "RL-STB1572", "prefix": "STB1572", "description": "Steel toe board 1572", "category": "accessory", "quantity": 20},
    {"sku": "RL-LAD2220X300", "prefix": "LAD2220", "description": "Steel ladder 2220 x 300", "category": "accessory", "quantity": 72},
    {"sku": "RL-BR0732", "prefix": "BR0732", "description": "Bracket 732", "category": "accessory", "quantity": 8},
    {"sku": "RL-SWC", "prefix": "SWC", "description": "Swivel coupler", "category": "accessory", "quantity": 20},
    {"sku": "RL-SWCW", "prefix": "SWCW", "description": "Swivel coupler with wedge", "category": "accessory", "quantity": 20},
    {"sku": "RL-CCP", "prefix": "CCP", "description": "Coupler with coupling pin", "category": "accessory", "quantity": 4},
    {"sku": "RL-CWR", "prefix": "CWR", "description": "Coupler with wedge ring", "category": "accessory", "quantity": 40},
    {"sku": "RL-RRC", "prefix": "RRC", "description": "Round ring clamp", "category": "accessory", "quantity": 20},
    {"sku": "RL-RR", "prefix": "RR", "description": "Round ring", "category": "accessory", "quantity": 40},
    {"sku": "RL-LE", "prefix": "LE", "description": "Ledger end", "category": "accessory", "quantity": 100},
    {"sku": "RL-DRE", "prefix": "DRE", "description": "Diagonal right end", "category": "accessory", "quantity": 10},
    {"sku": "RL-DLE", "prefix": "DLE", "description": "Diagonal left end", "category": "accessory", "quantity": 10},
    {"sku": "RL-GP", "prefix": "GP", "description": "Gravity pin", "category": "accessory", "quantity": 565},
    {"sku": "RL-CW38X500", "prefix": "CW38500", "description": "Caster wheel 38x500", "category": "accessory", "quantity": 56},
]

BASELINE_BY_SKU = {spec["sku"]: spec for spec in INVENTORY_BASELINE}
BASELINE_TARGET_ITEMS = sum(spec["quantity"] for spec in INVENTORY_BASELINE)

DEMO_ITEM_STATES = {
    "L3072-000118": {"status": "onsite", "location": "jobsite", "current_jobsite": "Obra Puente Norte", "last_inspection_at": date(2026, 3, 28)},
    "L1088-000082": {"status": "reserved", "location": "warehouse", "current_jobsite": None, "last_inspection_at": date(2026, 4, 16)},
    "SP2072-000044": {"status": "maintenance", "location": "warehouse", "current_jobsite": None, "last_inspection_at": date(2026, 4, 15)},
    "BC330-000051": {"status": "available", "location": "warehouse", "current_jobsite": None, "last_inspection_at": date(2026, 4, 12)},
    "V20-000231": {"status": "available", "location": "warehouse", "current_jobsite": None, "last_inspection_at": date(2026, 4, 10)},
}


def _build_inventory_serial(prefix: str, sequence: int) -> str:
    return f"{prefix}-{sequence:06d}"


def _get_inventory_source(sku: str, serial: str) -> str:
    spec = BASELINE_BY_SKU.get(sku)
    if spec is None:
        return "manual"

    prefix = f"{spec['prefix']}-"
    if not serial.startswith(prefix):
        return "manual"

    sequence_text = serial.removeprefix(prefix)
    if not sequence_text.isdigit():
        return "manual"

    sequence = int(sequence_text)
    return "baseline" if 1 <= sequence <= spec["quantity"] else "manual"


def _serialize_inventory_item(row: InventoryItemModel) -> InventoryItem:
    return InventoryItem(
        sku=row.sku,
        serial=row.serial,
        category=row.category,
        description=row.description,
        status=row.status,
        location=row.location,
        current_jobsite=row.current_jobsite,
        last_inspection_at=row.last_inspection_at,
        source=_get_inventory_source(row.sku, row.serial),
    )


def _sync_inventory_baseline(db: Session) -> None:
    used_serials = set(db.scalars(select(InventoryItemModel.serial)).all())

    for spec in INVENTORY_BASELINE:
        existing_items = db.scalars(select(InventoryItemModel.serial).where(InventoryItemModel.sku == spec["sku"])).all()
        missing_count = spec["quantity"] - len(existing_items)
        if missing_count <= 0:
            continue

        next_sequence = 1
        created = 0
        while created < missing_count:
            serial = _build_inventory_serial(spec["prefix"], next_sequence)
            next_sequence += 1
            if serial in used_serials:
                continue

            db.add(
                InventoryItemModel(
                    sku=spec["sku"],
                    serial=serial,
                    category=spec["category"],
                    description=spec["description"],
                    status="available",
                    location="warehouse",
                )
            )
            used_serials.add(serial)
            created += 1

    demo_items = db.scalars(select(InventoryItemModel).where(InventoryItemModel.serial.in_(DEMO_ITEM_STATES.keys()))).all()
    for item in demo_items:
        state = DEMO_ITEM_STATES[item.serial]
        item.status = state["status"]
        item.location = state["location"]
        item.current_jobsite = state["current_jobsite"]
        item.last_inspection_at = state["last_inspection_at"]


def seed_database(db: Session) -> None:
    _sync_inventory_baseline(db)

    if not db.scalar(select(KitDefinitionModel.id).where(KitDefinitionModel.code == "KIT-TORRE-2X3").limit(1)):
        db.add(
            KitDefinitionModel(
                code="KIT-TORRE-2X3",
                name="Torre 2x3",
                span_meters="2 x 3",
                level_count=4,
                available_to_commit=True,
                components=[
                    KitComponentModel(sku="RL-V2000", description="Vertical 2.0m", quantity=8),
                    KitComponentModel(sku="RL-L3072", description="Ledger 3072", quantity=12),
                    KitComponentModel(sku="RL-L2072", description="Ledger 2072", quantity=8),
                    KitComponentModel(sku="RL-D3072X2000", description="Diagonal 3072x2000", quantity=4),
                    KitComponentModel(sku="RL-D2072X2000", description="Diagonal 2072x2000", quantity=4),
                    KitComponentModel(sku="RL-SP3072", description="Scaffold plank 3072", quantity=4),
                    KitComponentModel(sku="RL-BC330", description="Base collar 330", quantity=4),
                ],
            )
        )

    if not db.scalar(select(KitDefinitionModel.id).where(KitDefinitionModel.code == "KIT-ARRANQUE-001").limit(1)):
        db.add(
            KitDefinitionModel(
                code="KIT-ARRANQUE-001",
                name="Modulo de arranque",
                span_meters="1 x 1",
                level_count=1,
                available_to_commit=True,
                components=[
                    KitComponentModel(sku="RL-V2000", description="Vertical 2.0m", quantity=1),
                    KitComponentModel(sku="RL-BC330", description="Base collar 330", quantity=1),
                ],
            )
        )

    if not db.scalar(select(ContractOverviewModel.id).limit(1)):
        db.add(
            ContractOverviewModel(
                contract_number="ALQ-2026-0142",
                customer_name="Constructora Horizonte SAS",
                jobsite_name="Obra Puente Norte",
                billing_model="monthly",
                start_date=date(2026, 4, 1),
                end_date=date(2026, 6, 30),
                status="active",
                monthly_value=18500000,
                deposit_value=7500000,
            )
        )

    if not db.scalar(select(MaintenanceRecordModel.id).limit(1)):
        db.add(
            MaintenanceRecordModel(
                work_order="MTTO-00981",
                serial="SP2072-000044",
                finding="Deformacion en superficie de apoyo",
                action_taken="Rectificado y prueba de carga",
                cost_charged_to_customer=350000,
                returned_at=date(2026, 4, 20),
                next_due_review=date(2026, 7, 20),
            )
        )

    if not db.scalar(select(FinanceSnapshotModel.id).limit(1)):
        db.add(
            FinanceSnapshotModel(
                monthly_recurring_revenue=126500000,
                rental_portfolio_value=984000000,
                open_deposits=48100000,
                overdue_invoices=6,
                overdue_amount=19350000,
            )
        )

    if not db.scalar(select(CustomerOverviewModel.id).limit(1)):
        db.add_all(
            [
                CustomerOverviewModel(
                    customer_code="CLI-0018",
                    name="Constructora Horizonte SAS",
                    city="Bogota",
                    active_projects=3,
                    risk_level="medium",
                    last_contract_at=date(2026, 4, 1),
                ),
                CustomerOverviewModel(
                    customer_code="CLI-0031",
                    name="Montajes Industriales del Centro",
                    city="Medellin",
                    active_projects=1,
                    risk_level="low",
                    last_contract_at=date(2026, 3, 18),
                ),
            ]
        )

    default_roles = {
        "admin": {
            "name": "Administrador",
            "module_permissions": {
                "inventory": ["read", "write", "dispatch"],
                "contracts": ["read", "write", "approve"],
                "maintenance": ["read", "write"],
                "finance": ["read", "write"],
                "security": ["read", "write"],
                "crm": ["read"],
            },
        },
        "operator": {
            "name": "Operario",
            "module_permissions": {
                "inventory": ["read", "dispatch", "return"],
                "maintenance": ["read", "write"],
                "contracts": ["read"],
            },
        },
        "accounting": {
            "name": "Contabilidad",
            "module_permissions": {
                "contracts": ["read"],
                "finance": ["read", "write", "invoice"],
                "crm": ["read"],
                "security": ["read"],
            },
        },
    }
    existing_roles = {
        role.code: role
        for role in db.scalars(select(RoleDefinitionModel).where(RoleDefinitionModel.code.in_(default_roles.keys()))).all()
    }
    for role_code, role_data in default_roles.items():
        role = existing_roles.get(role_code)
        if role is None:
            db.add(
                RoleDefinitionModel(
                    code=role_code,
                    name=role_data["name"],
                    module_permissions=role_data["module_permissions"],
                )
            )
            continue
        role.name = role_data["name"]
        role.module_permissions = role_data["module_permissions"]

    if not db.scalar(select(UserModel.id).limit(1)):
        db.add_all(
            [
                UserModel(
                    username="admin",
                    full_name="Administrador General",
                    password_hash=hash_password("Admin123*"),
                    is_active=True,
                    role_code="admin",
                ),
                UserModel(
                    username="operario",
                    full_name="Operario Principal",
                    password_hash=hash_password("Operario123*"),
                    is_active=True,
                    role_code="operator",
                ),
                UserModel(
                    username="contabilidad",
                    full_name="Contabilidad Invein",
                    password_hash=hash_password("Conta123*"),
                    is_active=True,
                    role_code="accounting",
                ),
            ]
        )

    if not db.scalar(select(AuditEventModel.id).limit(1)):
        db.add_all(
            [
                AuditEventModel(
                    happened_at=datetime(2026, 4, 23, 8, 30),
                    actor="mlopez",
                    action="approved_contract",
                    module="contracts",
                    entity_reference="ALQ-2026-0142",
                ),
                AuditEventModel(
                    happened_at=datetime(2026, 4, 23, 10, 15),
                    actor="rmesa",
                    action="registered_return",
                    module="inventory",
                    entity_reference="REM-00091",
                ),
                AuditEventModel(
                    happened_at=datetime(2026, 4, 23, 12, 0),
                    actor="contabilidad",
                    action="flagged_overdue_invoice",
                    module="finance",
                    entity_reference="FAC-00061",
                ),
            ]
        )

    db.commit()


def get_inventory_items(db: Session) -> list[InventoryItem]:
    rows = db.scalars(select(InventoryItemModel).order_by(InventoryItemModel.serial)).all()
    return [_serialize_inventory_item(row) for row in rows]


def get_inventory_component_summary(db: Session) -> list[InventoryComponentSummary]:
    rows = db.scalars(select(InventoryItemModel).order_by(InventoryItemModel.description, InventoryItemModel.serial)).all()
    grouped: dict[str, dict[str, object]] = {}

    for row in rows:
        bucket = grouped.setdefault(
            row.sku,
            {
                "sku": row.sku,
                "description": row.description,
                "category": row.category,
                "baseline_target_items": BASELINE_BY_SKU.get(row.sku, {}).get("quantity", 0),
                "baseline_items": 0,
                "manual_items": 0,
                "status_counts": Counter(),
            },
        )
        bucket["status_counts"][row.status] += 1
        if _get_inventory_source(row.sku, row.serial) == "baseline":
            bucket["baseline_items"] += 1
        else:
            bucket["manual_items"] += 1

    summaries: list[InventoryComponentSummary] = []
    for bucket in grouped.values():
        status_counts: Counter[str] = bucket["status_counts"]
        summaries.append(
            InventoryComponentSummary(
                sku=bucket["sku"],
                description=bucket["description"],
                category=bucket["category"],
                baseline_target_items=bucket["baseline_target_items"],
                baseline_items=bucket["baseline_items"],
                manual_items=bucket["manual_items"],
                total_items=sum(status_counts.values()),
                available_items=status_counts.get("available", 0),
                reserved_items=status_counts.get("reserved", 0),
                onsite_items=status_counts.get("onsite", 0),
                inspection_items=status_counts.get("inspection", 0),
                maintenance_items=status_counts.get("maintenance", 0),
                retired_items=status_counts.get("retired", 0),
            )
        )

    return sorted(summaries, key=lambda item: item.description)


def create_inventory_item(
    db: Session,
    sku: str,
    serial: str,
    category: str,
    description: str,
    status_value: str,
    location: str,
    current_jobsite: str | None,
    last_inspection_at: date | None,
) -> InventoryItem:
    existing_item = db.scalar(select(InventoryItemModel).where(InventoryItemModel.serial == serial))
    if existing_item is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El serial ya existe")

    item = InventoryItemModel(
        sku=sku,
        serial=serial,
        category=category,
        description=description,
        status=status_value,
        location=location,
        current_jobsite=current_jobsite,
        last_inspection_at=last_inspection_at,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_inventory_item(item)


def update_inventory_item(
    db: Session,
    serial: str,
    status_value: str,
    location: str,
    current_jobsite: str | None,
    last_inspection_at: date | None,
) -> InventoryItem:
    item = db.scalar(select(InventoryItemModel).where(InventoryItemModel.serial == serial))
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="La pieza no existe")

    item.status = status_value
    item.location = location
    item.current_jobsite = current_jobsite
    item.last_inspection_at = last_inspection_at
    db.commit()
    db.refresh(item)
    return _serialize_inventory_item(item)


def get_inventory_summary(db: Session) -> InventorySummary:
    rows = db.scalars(select(InventoryItemModel).order_by(InventoryItemModel.serial)).all()
    counts = Counter(row.status for row in rows)
    total_items = len(rows)
    baseline_items = sum(1 for row in rows if _get_inventory_source(row.sku, row.serial) == "baseline")
    manual_items = total_items - baseline_items
    utilization_rate = round(((counts.get("onsite", 0) + counts.get("reserved", 0)) / total_items) * 100, 2) if total_items else 0

    return InventorySummary(
        total_items=total_items,
        baseline_target_items=BASELINE_TARGET_ITEMS,
        baseline_items=baseline_items,
        manual_items=manual_items,
        available_items=counts.get("available", 0),
        reserved_items=counts.get("reserved", 0),
        onsite_items=counts.get("onsite", 0),
        maintenance_items=counts.get("maintenance", 0),
        utilization_rate=utilization_rate,
    )


def _compute_available_inventory_by_sku(db: Session) -> Counter[str]:
    available_rows = db.scalars(
        select(InventoryItemModel.sku).where(InventoryItemModel.status == "available")
    ).all()
    return Counter(available_rows)


def _serialize_kit_definition(row: KitDefinitionModel, available_by_sku: Counter[str]) -> KitDefinition:
    return KitDefinition(
        code=row.code,
        name=row.name,
        span_meters=row.span_meters,
        level_count=row.level_count,
        available_to_commit=all(available_by_sku.get(component.sku, 0) >= component.quantity for component in row.components),
        components=[KitComponent.model_validate(component) for component in row.components],
    )


def get_kit_definitions(db: Session) -> list[KitDefinition]:
    rows = db.scalars(
        select(KitDefinitionModel)
        .options(selectinload(KitDefinitionModel.components))
        .order_by(KitDefinitionModel.code)
    ).all()
    available_by_sku = _compute_available_inventory_by_sku(db)
    return [_serialize_kit_definition(row, available_by_sku) for row in rows]


def _register_audit_event(db: Session, *, actor: str, action: str, module: str, entity_reference: str) -> None:
    db.add(
        AuditEventModel(
            happened_at=datetime.utcnow(),
            actor=actor,
            action=action,
            module=module,
            entity_reference=entity_reference,
        )
    )


def _build_contract(
    *,
    contract_number: str,
    customer_name: str,
    jobsite_name: str,
    billing_model: str,
    start_date: date,
    end_date: date,
    status_value: str,
    monthly_value: float,
    deposit_value: float,
) -> ContractOverviewModel:
    return ContractOverviewModel(
        contract_number=contract_number,
        customer_name=customer_name,
        jobsite_name=jobsite_name,
        billing_model=billing_model,
        start_date=start_date,
        end_date=end_date,
        status=status_value,
        monthly_value=monthly_value,
        deposit_value=deposit_value,
    )


def _serialize_maintenance_record(
    row: MaintenanceRecordModel,
    item: InventoryItemModel | None,
) -> MaintenanceRecordDetail:
    item_status = item.status if item is not None else "retired"
    return MaintenanceRecordDetail(
        work_order=row.work_order,
        serial=row.serial,
        finding=row.finding,
        action_taken=row.action_taken,
        cost_charged_to_customer=row.cost_charged_to_customer,
        returned_at=row.returned_at,
        next_due_review=row.next_due_review,
        item_status=item_status,
        releasable=item is not None and item.status != "available",
    )


def reserve_kit(db: Session, code: str, *, actor: str, contract_payload: ContractCreate | None = None) -> KitReservationResult:
    kit = db.scalar(
        select(KitDefinitionModel)
        .options(selectinload(KitDefinitionModel.components))
        .where(KitDefinitionModel.code == code)
    )
    if kit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="El kit no existe")

    reserved_items: list[InventoryItemModel] = []
    missing_components: list[str] = []

    for component in kit.components:
        items = db.scalars(
            select(InventoryItemModel)
            .where(
                InventoryItemModel.sku == component.sku,
                InventoryItemModel.status == "available",
            )
            .order_by(InventoryItemModel.serial)
        ).all()

        if len(items) < component.quantity:
            missing_components.append(f"{component.sku}: faltan {component.quantity - len(items)}")
            continue

        reserved_items.extend(items[:component.quantity])

    if missing_components:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Stock insuficiente para reservar {code}. {'; '.join(missing_components)}",
        )

    created_contract: ContractOverviewModel | None = None
    reservation_jobsite = f"Reserva kit {code}"

    if contract_payload is not None:
        existing_contract = db.scalar(
            select(ContractOverviewModel).where(ContractOverviewModel.contract_number == contract_payload.contract_number)
        )
        if existing_contract is not None:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El numero de contrato ya existe")
        if contract_payload.end_date < contract_payload.start_date:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="La fecha final no puede ser menor a la inicial",
            )

        created_contract = _build_contract(
            contract_number=contract_payload.contract_number,
            customer_name=contract_payload.customer_name,
            jobsite_name=contract_payload.jobsite_name,
            billing_model=contract_payload.billing_model,
            start_date=contract_payload.start_date,
            end_date=contract_payload.end_date,
            status_value=contract_payload.status.value,
            monthly_value=contract_payload.monthly_value,
            deposit_value=contract_payload.deposit_value,
        )
        db.add(created_contract)
        reservation_jobsite = contract_payload.jobsite_name

    for item in reserved_items:
        item.status = "reserved"
        item.current_jobsite = reservation_jobsite

    _register_audit_event(db, actor=actor, action="Reserved kit", module="inventory", entity_reference=code)
    for item in reserved_items:
        _register_audit_event(db, actor=actor, action="Reserved piece", module="inventory", entity_reference=item.serial)
    if created_contract is not None:
        _register_audit_event(
            db,
            actor=actor,
            action="Created contract from kit",
            module="contracts",
            entity_reference=created_contract.contract_number,
        )

    db.commit()

    if created_contract is not None:
        db.refresh(created_contract)

    return KitReservationResult(
        code=code,
        reserved_serials=[item.serial for item in reserved_items],
        reserved_count=len(reserved_items),
        message=f"Kit {code} reservado con {len(reserved_items)} piezas.",
        contract_number=created_contract.contract_number if created_contract is not None else None,
    )


def get_contracts(db: Session) -> list[ContractOverview]:
    rows = db.scalars(select(ContractOverviewModel).order_by(ContractOverviewModel.contract_number)).all()
    return [ContractOverview.model_validate(row) for row in rows]


def update_contract_status(
    db: Session,
    contract_number: str,
    status_value: str,
) -> ContractOverview:
    contract = db.scalar(select(ContractOverviewModel).where(ContractOverviewModel.contract_number == contract_number))
    if contract is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="El contrato no existe")

    contract.status = status_value
    db.commit()
    db.refresh(contract)
    return ContractOverview.model_validate(contract)


def create_contract(
    db: Session,
    contract_number: str,
    customer_name: str,
    jobsite_name: str,
    billing_model: str,
    start_date: date,
    end_date: date,
    status_value: str,
    monthly_value: float,
    deposit_value: float,
) -> ContractOverview:
    existing_contract = db.scalar(
        select(ContractOverviewModel).where(ContractOverviewModel.contract_number == contract_number)
    )
    if existing_contract is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El numero de contrato ya existe")
    if end_date < start_date:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La fecha final no puede ser menor a la inicial")

    contract = _build_contract(
        contract_number=contract_number,
        customer_name=customer_name,
        jobsite_name=jobsite_name,
        billing_model=billing_model,
        start_date=start_date,
        end_date=end_date,
        status_value=status_value,
        monthly_value=monthly_value,
        deposit_value=deposit_value,
    )
    db.add(contract)
    db.commit()
    db.refresh(contract)
    return ContractOverview.model_validate(contract)


def get_maintenance_records(db: Session) -> list[MaintenanceRecordDetail]:
    rows = db.scalars(select(MaintenanceRecordModel).order_by(MaintenanceRecordModel.work_order)).all()
    serials = [row.serial for row in rows]
    items = db.scalars(select(InventoryItemModel).where(InventoryItemModel.serial.in_(serials))).all() if serials else []
    items_by_serial = {item.serial: item for item in items}
    return [_serialize_maintenance_record(row, items_by_serial.get(row.serial)) for row in rows]


def create_maintenance_record(
    db: Session,
    payload: MaintenanceRecordCreate,
    *,
    actor: str,
) -> MaintenanceRecordDetail:
    existing_record = db.scalar(select(MaintenanceRecordModel).where(MaintenanceRecordModel.work_order == payload.work_order))
    if existing_record is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="La orden de mantenimiento ya existe")

    item = db.scalar(select(InventoryItemModel).where(InventoryItemModel.serial == payload.serial))
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="La pieza no existe")

    record = MaintenanceRecordModel(
        work_order=payload.work_order,
        serial=payload.serial,
        finding=payload.finding,
        action_taken=payload.action_taken,
        cost_charged_to_customer=payload.cost_charged_to_customer,
        returned_at=payload.returned_at,
        next_due_review=payload.next_due_review,
    )
    db.add(record)

    item.status = "maintenance"
    item.location = "warehouse"
    item.current_jobsite = None

    _register_audit_event(db, actor=actor, action="Opened maintenance order", module="maintenance", entity_reference=payload.work_order)
    _register_audit_event(db, actor=actor, action="Sent piece to maintenance", module="inventory", entity_reference=payload.serial)

    db.commit()
    db.refresh(record)
    db.refresh(item)
    return _serialize_maintenance_record(record, item)


def release_maintenance_record(
    db: Session,
    work_order: str,
    payload: MaintenanceRelease,
    *,
    actor: str,
) -> MaintenanceRecordDetail:
    record = db.scalar(select(MaintenanceRecordModel).where(MaintenanceRecordModel.work_order == work_order))
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="La orden de mantenimiento no existe")

    item = db.scalar(select(InventoryItemModel).where(InventoryItemModel.serial == record.serial))
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="La pieza no existe")
    if item.status == "available":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="La pieza ya esta disponible")

    record.action_taken = payload.action_taken
    if payload.next_due_review is not None:
        record.next_due_review = payload.next_due_review

    item.status = "available"
    item.location = "warehouse"
    item.current_jobsite = None
    item.last_inspection_at = payload.last_inspection_at or date.today()

    _register_audit_event(db, actor=actor, action="Released maintenance order", module="maintenance", entity_reference=work_order)
    _register_audit_event(db, actor=actor, action="Released piece from maintenance", module="inventory", entity_reference=record.serial)

    db.commit()
    db.refresh(record)
    db.refresh(item)
    return _serialize_maintenance_record(record, item)


def get_finance_snapshot(db: Session) -> FinanceSnapshot:
    row = db.scalar(select(FinanceSnapshotModel).limit(1))
    if row is None:
        return FinanceSnapshot(
            monthly_recurring_revenue=0,
            rental_portfolio_value=0,
            open_deposits=0,
            overdue_invoices=0,
            overdue_amount=0,
        )
    return FinanceSnapshot.model_validate(row)


def get_customers(db: Session) -> list[CustomerOverview]:
    rows = db.scalars(select(CustomerOverviewModel).order_by(CustomerOverviewModel.customer_code)).all()
    return [CustomerOverview.model_validate(row) for row in rows]


def get_roles(db: Session) -> list[RoleDefinition]:
    rows = db.scalars(select(RoleDefinitionModel).order_by(RoleDefinitionModel.code)).all()
    return [RoleDefinition.model_validate(row) for row in rows]


def get_audit_events(db: Session) -> list[AuditEvent]:
    rows = db.scalars(select(AuditEventModel).order_by(desc(AuditEventModel.happened_at))).all()
    return [AuditEvent.model_validate(row) for row in rows]


def get_dashboard_snapshot(db: Session) -> DashboardSnapshot:
    summary = get_inventory_summary(db)
    contracts = get_contracts(db)
    kits = get_kit_definitions(db)
    finance = get_finance_snapshot(db)
    maintenance = get_maintenance_records(db)
    customers = get_customers(db)
    events = get_audit_events(db)[:3]

    metrics = [
        DashboardMetric(
            label="Utilizacion del inventario",
            value=f"{summary.utilization_rate:.1f}%",
            change=f"{summary.available_items} piezas disponibles para comprometer",
            tone="accent",
        ),
        DashboardMetric(
            label="Contratos activos",
            value=str(sum(1 for contract in contracts if contract.status == "active")),
            change=f"{len(contracts)} contratos cargados en el sistema",
            tone="warning",
        ),
        DashboardMetric(
            label="Facturas vencidas",
            value=f"${finance.overdue_amount / 1_000_000:.2f}M",
            change=f"{finance.overdue_invoices} documentos requieren gestion",
            tone="danger",
        ),
        DashboardMetric(
            label="Activos en mantenimiento",
            value=str(summary.maintenance_items),
            change=f"{len(maintenance)} ordenes registradas",
            tone="warning",
        ),
    ]

    modules = [
        DashboardModuleCard(
            title="Inventario dinamico",
            description="Trazabilidad persistente por pieza con estados y ubicacion real.",
            primary_action="Ver stock critico",
            secondary_action="Registrar movimiento",
            items=[f"{summary.total_items} piezas", f"{summary.available_items} disponibles", f"{summary.reserved_items} reservadas"],
        ),
        DashboardModuleCard(
            title="Kits automáticos",
            description="Kits preconfigurados con componentes almacenados en base de datos.",
            primary_action="Crear kit",
            secondary_action="Simular Torre 2x3",
            items=[f"{sum(1 for kit in kits if kit.available_to_commit)} disponibles", "Desglose persistente", "Reserva inmediata"],
        ),
        DashboardModuleCard(
            title="Contratos y alquiler",
            description="Contratos y cobros centralizados para venta y alquiler.",
            primary_action="Nuevo contrato",
            secondary_action="Ver actas digitales",
            items=[f"{len(contracts)} contratos", "Despacho", "Devolucion"],
        ),
        DashboardModuleCard(
            title="Mantenimiento",
            description="Registro persistente de intervenciones y costos post-retorno.",
            primary_action="Abrir orden",
            secondary_action="Programar revision",
            items=[f"{len(maintenance)} ordenes", "Hallazgos", "Costos"],
        ),
        DashboardModuleCard(
            title="Finanzas",
            description="Depositos, recurrencia y cartera consolidados por contrato.",
            primary_action="Emitir factura",
            secondary_action="Ver cartera",
            items=["MRR", "Depositos", "Reportes"],
        ),
        DashboardModuleCard(
            title="CRM de obras",
            description="Clientes y obras con actividad operativa centralizada.",
            primary_action="Crear cliente",
            secondary_action="Ver mapa de obras",
            items=[f"{len(customers)} clientes", "Obras", "Historial"],
        ),
    ]

    timeline = [
        DashboardTimelineItem(
            time=event.happened_at.strftime("%H:%M"),
            title=event.action.replace("_", " ").capitalize(),
            detail=f"{event.actor} registro un evento en {event.module} sobre {event.entity_reference}.",
            state="danger" if event.module == "finance" else ("warning" if event.module == "inventory" else "ok"),
        )
        for event in events
    ]

    return DashboardSnapshot(metrics=metrics, modules=modules, timeline=timeline)
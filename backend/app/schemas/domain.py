from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class DomainSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class PieceCategory(str, Enum):
    vertical = "vertical"
    horizontal = "horizontal"
    diagonal = "diagonal"
    platform = "platform"
    accessory = "accessory"


class InventoryStatus(str, Enum):
    available = "available"
    reserved = "reserved"
    onsite = "onsite"
    inspection = "inspection"
    maintenance = "maintenance"
    retired = "retired"


class ItemLocation(str, Enum):
    warehouse = "warehouse"
    jobsite = "jobsite"
    transit = "transit"


class InventorySource(str, Enum):
    baseline = "baseline"
    manual = "manual"


class ContractStatus(str, Enum):
    draft = "draft"
    active = "active"
    closed = "closed"


class InventoryItem(DomainSchema):
    sku: str
    serial: str
    category: PieceCategory
    description: str
    status: InventoryStatus
    location: ItemLocation
    current_jobsite: str | None = None
    last_inspection_at: date | None = None
    source: InventorySource


class InventoryItemCreate(DomainSchema):
    sku: str = Field(min_length=2, max_length=50)
    serial: str = Field(min_length=3, max_length=50)
    category: PieceCategory
    description: str = Field(min_length=3, max_length=255)
    status: InventoryStatus
    location: ItemLocation
    current_jobsite: str | None = Field(default=None, max_length=120)
    last_inspection_at: date | None = None


class InventoryItemUpdate(DomainSchema):
    status: InventoryStatus
    location: ItemLocation
    current_jobsite: str | None = Field(default=None, max_length=120)
    last_inspection_at: date | None = None


class InventorySummary(DomainSchema):
    total_items: int
    baseline_target_items: int
    baseline_items: int
    manual_items: int
    available_items: int
    reserved_items: int
    onsite_items: int
    maintenance_items: int
    utilization_rate: float = Field(ge=0, le=100)


class InventoryComponentSummary(DomainSchema):
    sku: str
    description: str
    category: PieceCategory
    baseline_target_items: int
    baseline_items: int
    manual_items: int
    total_items: int
    available_items: int
    reserved_items: int
    onsite_items: int
    inspection_items: int
    maintenance_items: int
    retired_items: int


class KitComponent(DomainSchema):
    sku: str
    description: str
    quantity: int


class KitDefinition(DomainSchema):
    code: str
    name: str
    span_meters: str
    level_count: int
    components: list[KitComponent]
    available_to_commit: bool


class KitReservationResult(DomainSchema):
    code: str
    reserved_serials: list[str]
    reserved_count: int
    message: str
    contract_number: str | None = None


class KitReservationRequest(DomainSchema):
    contract: "ContractCreate | None" = None


class ContractOverview(DomainSchema):
    contract_number: str
    customer_name: str
    jobsite_name: str
    billing_model: str
    start_date: date
    end_date: date
    status: ContractStatus
    monthly_value: float
    deposit_value: float


class ContractCreate(DomainSchema):
    contract_number: str = Field(min_length=4, max_length=50)
    customer_name: str = Field(min_length=3, max_length=150)
    jobsite_name: str = Field(min_length=3, max_length=150)
    billing_model: str = Field(min_length=3, max_length=30)
    start_date: date
    end_date: date
    status: ContractStatus
    monthly_value: float = Field(ge=0)
    deposit_value: float = Field(ge=0)


class ContractUpdate(DomainSchema):
    status: ContractStatus


class MaintenanceRecord(DomainSchema):
    work_order: str
    serial: str
    finding: str
    action_taken: str
    cost_charged_to_customer: float
    returned_at: date
    next_due_review: date


class MaintenanceRecordDetail(MaintenanceRecord):
    item_status: InventoryStatus
    releasable: bool


class MaintenanceRecordCreate(DomainSchema):
    work_order: str = Field(min_length=4, max_length=50)
    serial: str = Field(min_length=3, max_length=50)
    finding: str = Field(min_length=3, max_length=500)
    action_taken: str = Field(default="Pendiente de reparacion", min_length=3, max_length=500)
    cost_charged_to_customer: float = Field(ge=0)
    returned_at: date
    next_due_review: date


class MaintenanceRelease(DomainSchema):
    action_taken: str = Field(min_length=3, max_length=500)
    next_due_review: date | None = None
    last_inspection_at: date | None = None


class FinanceSnapshot(DomainSchema):
    monthly_recurring_revenue: float
    rental_portfolio_value: float
    open_deposits: float
    overdue_invoices: int
    overdue_amount: float


class CustomerOverview(DomainSchema):
    customer_code: str
    name: str
    city: str
    active_projects: int
    risk_level: str
    last_contract_at: date


class RoleDefinition(DomainSchema):
    code: str
    name: str
    module_permissions: dict[str, list[str]]


class AuditEvent(DomainSchema):
    happened_at: datetime
    actor: str
    action: str
    module: str
    entity_reference: str


class DashboardMetric(DomainSchema):
    label: str
    value: str
    change: str
    tone: str


class DashboardModuleCard(DomainSchema):
    title: str
    description: str
    primary_action: str
    secondary_action: str
    items: list[str]


class DashboardTimelineItem(DomainSchema):
    time: str
    title: str
    detail: str
    state: str


class DashboardSnapshot(DomainSchema):
    metrics: list[DashboardMetric]
    modules: list[DashboardModuleCard]
    timeline: list[DashboardTimelineItem]
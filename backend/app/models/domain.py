from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class InventoryItemModel(Base):
    __tablename__ = "inventory_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    sku: Mapped[str] = mapped_column(String(50), index=True)
    serial: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    category: Mapped[str] = mapped_column(String(30), index=True)
    description: Mapped[str] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(30), index=True)
    location: Mapped[str] = mapped_column(String(30), index=True)
    current_jobsite: Mapped[str | None] = mapped_column(String(120), nullable=True)
    last_inspection_at: Mapped[date | None] = mapped_column(Date, nullable=True)


class KitDefinitionModel(Base):
    __tablename__ = "kit_definitions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    span_meters: Mapped[str] = mapped_column(String(50))
    level_count: Mapped[int] = mapped_column(Integer)
    available_to_commit: Mapped[bool] = mapped_column(Boolean, default=True)
    components: Mapped[list["KitComponentModel"]] = relationship(
        back_populates="kit_definition",
        cascade="all, delete-orphan",
    )


class KitComponentModel(Base):
    __tablename__ = "kit_components"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kit_definition_id: Mapped[int] = mapped_column(ForeignKey("kit_definitions.id"))
    sku: Mapped[str] = mapped_column(String(50))
    description: Mapped[str] = mapped_column(String(255))
    quantity: Mapped[int] = mapped_column(Integer)
    kit_definition: Mapped[KitDefinitionModel] = relationship(back_populates="components")


class ContractOverviewModel(Base):
    __tablename__ = "contracts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contract_number: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    customer_name: Mapped[str] = mapped_column(String(150), index=True)
    jobsite_name: Mapped[str] = mapped_column(String(150))
    billing_model: Mapped[str] = mapped_column(String(30))
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(30), index=True)
    monthly_value: Mapped[float] = mapped_column(Float)
    deposit_value: Mapped[float] = mapped_column(Float)


class MaintenanceRecordModel(Base):
    __tablename__ = "maintenance_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_order: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    serial: Mapped[str] = mapped_column(String(50), index=True)
    finding: Mapped[str] = mapped_column(Text)
    action_taken: Mapped[str] = mapped_column(Text)
    cost_charged_to_customer: Mapped[float] = mapped_column(Float)
    returned_at: Mapped[date] = mapped_column(Date)
    next_due_review: Mapped[date] = mapped_column(Date)


class FinanceSnapshotModel(Base):
    __tablename__ = "finance_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    monthly_recurring_revenue: Mapped[float] = mapped_column(Float)
    rental_portfolio_value: Mapped[float] = mapped_column(Float)
    open_deposits: Mapped[float] = mapped_column(Float)
    overdue_invoices: Mapped[int] = mapped_column(Integer)
    overdue_amount: Mapped[float] = mapped_column(Float)


class CustomerOverviewModel(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    customer_code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(150), index=True)
    city: Mapped[str] = mapped_column(String(100))
    active_projects: Mapped[int] = mapped_column(Integer)
    risk_level: Mapped[str] = mapped_column(String(30))
    last_contract_at: Mapped[date] = mapped_column(Date)


class RoleDefinitionModel(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(100))
    module_permissions: Mapped[dict[str, list[str]]] = mapped_column(JSON)
    users: Mapped[list["UserModel"]] = relationship(back_populates="role")


class UserModel(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(150))
    password_hash: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    role_code: Mapped[str] = mapped_column(ForeignKey("roles.code"), index=True)
    role: Mapped[RoleDefinitionModel] = relationship(back_populates="users")


class AuditEventModel(Base):
    __tablename__ = "audit_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    happened_at: Mapped[datetime] = mapped_column(DateTime, index=True)
    actor: Mapped[str] = mapped_column(String(80), index=True)
    action: Mapped[str] = mapped_column(String(80))
    module: Mapped[str] = mapped_column(String(50), index=True)
    entity_reference: Mapped[str] = mapped_column(String(80))
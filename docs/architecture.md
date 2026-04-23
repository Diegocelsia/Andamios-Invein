# Arquitectura ERP Ringlock

## 1. Arquitectura del sistema

Se adopta una arquitectura modular monolita preparada para evolucionar a servicios separados cuando aumenten concurrencia, multi-sede o integraciones externas.

### Decisiones concretas

- FastAPI para exponer contratos REST claros, tipados y listos para documentacion OpenAPI.
- React + TypeScript para un panel administrativo rapido de iterar y con componentes reutilizables.
- PostgreSQL como fuente de verdad transaccional para inventario, contratos, mantenimiento, finanzas y auditoria.
- Docker Compose como entorno local reproducible para desarrollo y despliegue on-premise inicial.
- JWT + RBAC persistente para separar accesos de administracion, operacion y finanzas.

### Capas backend

- API: rutas REST por modulo.
- Application: servicios de negocio como disponibilidad, reserva, facturacion y retorno.
- Domain: modelos, reglas de kits y estados de piezas.
- Infrastructure: PostgreSQL, almacenamiento documental, colas futuras, logs y auditoria.

## 2. Modelo de base de datos propuesto

### Catalogos

| Tabla | Campos clave |
| --- | --- |
| piece_types | id, code, category, description, nominal_length, weight |
| item_statuses | id, code, name |
| locations | id, type, name, city, address |
| roles | id, code, name |
| permissions | id, module, action |

### Inventario y trazabilidad

| Tabla | Campos clave |
| --- | --- |
| inventory_items | id, sku, serial, piece_type_id, status_id, current_location_id, purchased_at, retirement_reason |
| inventory_movements | id, item_id, movement_type, from_location_id, to_location_id, reference_type, reference_id, happened_at |
| inspections | id, item_id, result, notes, inspected_by, inspected_at |

### Kits y configuraciones

| Tabla | Campos clave |
| --- | --- |
| kit_definitions | id, code, name, description, active |
| kit_components | id, kit_definition_id, piece_type_id, quantity |
| kit_reservations | id, kit_definition_id, contract_id, status, reserved_at |

### Contratos y alquiler

| Tabla | Campos clave |
| --- | --- |
| customers | id, code, tax_id, name, phone, email, risk_level |
| jobsites | id, customer_id, name, city, address, latitude, longitude |
| contracts | id, number, customer_id, jobsite_id, contract_type, billing_model, start_date, end_date, status, deposit_amount |
| contract_lines | id, contract_id, item_type, reference_id, description, quantity, unit_price |
| dispatch_notes | id, contract_id, dispatched_by, dispatched_at, signed_document_path |
| return_notes | id, contract_id, received_by, received_at, signed_document_path |
| extensions | id, contract_id, new_end_date, reason, approved_by |

### Mantenimiento y costos

| Tabla | Campos clave |
| --- | --- |
| maintenance_orders | id, number, contract_id, customer_chargeable, status, opened_at, closed_at |
| maintenance_order_items | id, maintenance_order_id, item_id, finding, action_taken, cost |

### Finanzas

| Tabla | Campos clave |
| --- | --- |
| invoices | id, number, contract_id, invoice_type, issue_date, due_date, total, status |
| deposits | id, contract_id, amount, status, received_at, refunded_at |
| payments | id, invoice_id, amount, paid_at, payment_method |

### Seguridad y auditoria

| Tabla | Campos clave |
| --- | --- |
| users | id, username, password_hash, full_name, active |
| user_roles | id, user_id, role_id |
| role_permissions | id, role_id, permission_id |
| audit_logs | id, user_id, module, action, entity_type, entity_id, payload_json, happened_at |

## 3. Autenticacion y autorizacion

- Login por usuario y clave contra usuarios persistidos.
- Emision de token JWT firmado con HS256.
- Resolucion de permisos desde roles almacenados en base de datos.
- Proteccion por permiso para dashboard y modulos operativos.
- Auditoria visible en dashboard y endpoint de eventos.

## 4. Estructura de carpetas

```text
backend/
  app/
    api/routes/
    core/
    models/
    schemas/
    services/
    main.py
  tests/
frontend/
  src/
    components/
    layout/
    theme/
    App.tsx
    data.ts
    main.tsx
docs/
  architecture.md
```

## 5. Flujo completo: alquiler Torre 2x3

1. Comercial selecciona cliente y obra.
2. Operaciones elige kit Torre 2x3 y ejecuta validacion de componentes.
3. El sistema reserva verticales, horizontales, plataformas y accesorios requeridos.
4. Se genera contrato con modelo de cobro y deposito.
5. Bodega emite acta digital de entrega y despacho.
6. Las piezas cambian de estado a en obra y se registran movimientos.
7. Al retorno, recepcion genera acta de devolucion y dispara inspeccion.
8. Piezas con hallazgos entran a mantenimiento y los costos pueden imputarse al cliente.
9. Finanzas liquida alquiler, ajustes, deposito y facturacion recurrente.

## 6. Propuesta UI

- Sidebar persistente con modulos operativos.
- Dashboard con KPIs: utilizacion, contratos activos, cartera vencida y mantenimiento.
- Tarjetas modulares con acciones rapidas por dominio.
- Panel lateral de auditoria y flujo operativo sugerido.
- Pantalla de acceso previa con credenciales y carga de sesion.
- Uso de amarillo para acento, naranja para accion principal y rojo solo para estados criticos.

## 7. Escalabilidad

- Separar lectura operativa y analitica con replicas PostgreSQL cuando crezca la carga.
- Introducir Redis para reservas cortas, sesiones y cache de dashboard.
- Mover facturacion recurrente, actas PDF y alertas a workers asincronos.
- Externalizar documentos a S3 compatible cuando salga del entorno local.
- Habilitar multi-sede agregando company_id y branch_id a entidades transaccionales.

## 8. Endpoints API actuales

- GET /api/v1/health
- POST /api/v1/auth/login
- GET /api/v1/auth/me
- GET /api/v1/dashboard
- GET /api/v1/inventory/summary
- GET /api/v1/inventory/items
- POST /api/v1/inventory/items
- GET /api/v1/kits
- POST /api/v1/kits/{code}/reserve
- GET /api/v1/contracts
- POST /api/v1/contracts
- GET /api/v1/maintenance/records
- GET /api/v1/finance/snapshot
- GET /api/v1/crm/customers
- GET /api/v1/security/roles
- GET /api/v1/security/audit-events

Excepto health y login, los endpoints operativos requieren Authorization Bearer.

## 9. Componentes visuales sugeridos

- DashboardMetricCard
- InventoryStatusTable
- KitAvailabilityPanel
- ContractWizard
- DispatchNoteForm
- ReturnInspectionChecklist
- MaintenanceCostDrawer
- AccountsReceivableBoard
- JobsiteMapPanel
- AuditTrailList
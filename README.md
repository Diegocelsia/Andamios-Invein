# Andamios Invein ERP

ERP industrial para fabricacion, venta y alquiler de andamios Ringlock con API REST, panel web autenticado y persistencia en PostgreSQL.

## Stack elegido

- Backend: FastAPI
- Frontend: React + TypeScript + Vite
- Base de datos: PostgreSQL
- Contenedorizacion: Docker Compose
- Arquitectura: API REST, JWT, RBAC y modulos desacoplados por dominio

## Estructura

- [backend](backend)
- [frontend](frontend)
- [docs/architecture.md](docs/architecture.md)
- [docker-compose.yml](docker-compose.yml)

## Arranque local

### Backend

1. Crear entorno virtual de Python 3.11+
2. Ir a la carpeta backend e instalar dependencias con `pip install -e .[dev]`
3. Ejecutar `uvicorn app.main:app --reload` desde backend

### Frontend

1. Ir a la carpeta frontend
2. Instalar dependencias con `npm install`
3. Ejecutar `npm run dev`

Nota: en este entorno Windows/Node la ruta mas estable ya validada es Docker Compose.

### Docker

1. Ejecutar `docker compose up -d --build`
2. Frontend en http://localhost:5173
3. Backend en http://localhost:8000
4. API docs en http://localhost:8000/docs

## Acceso

La aplicacion web requiere autenticacion. Usuarios semilla disponibles:

- admin / Admin123*
- operario / Operario123*
- contabilidad / Conta123*

El frontend solicita credenciales al entrar y usa el token JWT para consumir los endpoints protegidos.

## Endpoints principales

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

Excepto health y login, las rutas operativas exigen token Bearer.

## Estado actual

Esta version deja operativo:

- Backend FastAPI con persistencia real en PostgreSQL mediante SQLAlchemy
- Dashboard React conectado a la API real
- Login JWT con RBAC por permisos
- Stack Docker validado con frontend, backend y base de datos
- Seeds iniciales para inventario, contratos, finanzas, auditoria y usuarios
- Reserva real de kits sobre inventario persistente

Siguiente paso recomendado: incorporar operaciones de alta y edicion por modulo y sumar migraciones formales de base de datos.
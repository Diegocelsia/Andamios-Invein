from fastapi import APIRouter

from app.api.routes.auth import router as auth_router
from app.api.routes.contracts import router as contracts_router
from app.api.routes.crm import router as crm_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.finance import router as finance_router
from app.api.routes.health import router as health_router
from app.api.routes.inventory import router as inventory_router
from app.api.routes.kits import router as kits_router
from app.api.routes.maintenance import router as maintenance_router
from app.api.routes.security import router as security_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(dashboard_router)
api_router.include_router(inventory_router)
api_router.include_router(kits_router)
api_router.include_router(contracts_router)
api_router.include_router(maintenance_router)
api_router.include_router(finance_router)
api_router.include_router(crm_router)
api_router.include_router(security_router)
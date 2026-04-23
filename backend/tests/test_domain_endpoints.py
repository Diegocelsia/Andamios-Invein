def test_inventory_summary_endpoint() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.get("/api/v1/inventory/summary", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    payload = response.json()
    assert payload["total_items"] == 3775
    assert payload["maintenance_items"] == 1


def test_inventory_components_endpoint_includes_vertical_2000() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.get("/api/v1/inventory/components", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    payload = response.json()
    vertical_2000 = next(item for item in payload if item["sku"] == "RL-V2000")
    assert vertical_2000["total_items"] == 376


def test_kits_endpoint_includes_tower() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.get("/api/v1/kits", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    payload = response.json()
    assert {item["code"] for item in payload} >= {"KIT-TORRE-2X3", "KIT-ARRANQUE-001"}


def test_starter_kit_can_be_reserved_by_admin() -> None:
    from fastapi.testclient import TestClient

    from app.db import SessionLocal
    from app.main import app
    from app.models.domain import InventoryItemModel

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.post("/api/v1/kits/KIT-ARRANQUE-001/reserve", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.json()["code"] == "KIT-ARRANQUE-001"
    assert response.json()["reserved_count"] == 2

    db = SessionLocal()
    try:
        items = db.query(InventoryItemModel).filter(InventoryItemModel.serial.in_(["V48-000231", "BASE-000051"])).all()
        assert all(item.status == "reserved" for item in items)
    finally:
        for item in items:
            item.status = "available"
            item.current_jobsite = None
        db.commit()
        db.close()


def test_kit_reservation_can_create_contract_and_audit_events() -> None:
    from fastapi.testclient import TestClient

    from app.db import SessionLocal
    from app.main import app
    from app.models.domain import AuditEventModel, ContractOverviewModel, InventoryItemModel

    contract_number = "ALQ-KIT-9101"

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.post(
            "/api/v1/kits/KIT-ARRANQUE-001/reserve",
            json={
                "contract": {
                    "contract_number": contract_number,
                    "customer_name": "Constructora Kit SAS",
                    "jobsite_name": "Obra Kit Norte",
                    "billing_model": "monthly",
                    "start_date": "2026-05-03",
                    "end_date": "2026-06-03",
                    "status": "active",
                    "monthly_value": 12000000,
                    "deposit_value": 4000000,
                }
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    assert response.json()["contract_number"] == contract_number

    db = SessionLocal()
    try:
        created_contract = db.query(ContractOverviewModel).filter(ContractOverviewModel.contract_number == contract_number).one_or_none()
        assert created_contract is not None
        assert created_contract.jobsite_name == "Obra Kit Norte"

        items = db.query(InventoryItemModel).filter(InventoryItemModel.serial.in_(["V48-000231", "BASE-000051"])) .all()
        assert all(item.status == "reserved" for item in items)
        assert all(item.current_jobsite == "Obra Kit Norte" for item in items)

        audit_events = db.query(AuditEventModel).filter(AuditEventModel.entity_reference.in_([contract_number, "KIT-ARRANQUE-001", "V48-000231", "BASE-000051"])) .all()
        assert {event.entity_reference for event in audit_events} >= {contract_number, "KIT-ARRANQUE-001", "V48-000231", "BASE-000051"}
    finally:
        for item in items:
            item.status = "available"
            item.current_jobsite = None
        db.query(AuditEventModel).filter(AuditEventModel.entity_reference.in_([contract_number, "KIT-ARRANQUE-001", "V48-000231", "BASE-000051"])) .delete(synchronize_session=False)
        if created_contract is not None:
            db.delete(created_contract)
        db.commit()
        db.close()


def test_kit_reservation_requires_dispatch_permission() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "contabilidad", "password": "Conta123*"})
        token = login.json()["access_token"]
        response = client.post("/api/v1/kits/KIT-ARRANQUE-001/reserve", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 403


def test_security_roles_endpoint() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.get("/api/v1/security/roles", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    payload = response.json()
    assert {item["code"] for item in payload} == {"admin", "operator", "accounting"}


def test_dashboard_endpoint() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.get("/api/v1/dashboard", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    payload = response.json()
    assert len(payload["metrics"]) == 4
    assert len(payload["modules"]) == 6


def test_auth_login_and_me_endpoint() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})

    assert login.status_code == 200
    assert me.status_code == 200
    assert me.json()["role_code"] == "admin"


def test_dashboard_requires_authentication() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        response = client.get("/api/v1/dashboard")

    assert response.status_code == 401


def test_inventory_item_can_be_created_by_admin() -> None:
    from fastapi.testclient import TestClient

    from app.db import SessionLocal
    from app.main import app
    from app.models.domain import InventoryItemModel

    serial = "TEST-INV-0001"

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        payload = {
            "sku": "RL-TEST-01",
            "serial": serial,
            "category": "accessory",
            "description": "Abrazadera de prueba",
            "status": "available",
            "location": "warehouse",
            "last_inspection_at": "2026-04-23",
        }
        response = client.post("/api/v1/inventory/items", json=payload, headers={"Authorization": f"Bearer {token}"})
        duplicate = client.post("/api/v1/inventory/items", json=payload, headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 201
    assert response.json()["serial"] == serial
    assert duplicate.status_code == 409

    db = SessionLocal()
    try:
        created_item = db.query(InventoryItemModel).filter(InventoryItemModel.serial == serial).one_or_none()
        assert created_item is not None
    finally:
        if created_item is not None:
            db.delete(created_item)
            db.commit()
        db.close()


def test_inventory_item_creation_requires_write_permission() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "operario", "password": "Operario123*"})
        token = login.json()["access_token"]
        response = client.post(
            "/api/v1/inventory/items",
            json={
                "sku": "RL-TEST-02",
                "serial": "TEST-INV-0002",
                "category": "vertical",
                "description": "Vertical de prueba",
                "status": "available",
                "location": "warehouse",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 403


def test_inventory_item_status_can_be_updated_by_admin() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.patch(
            "/api/v1/inventory/items/V48-000231",
            json={
                "status": "reserved",
                "location": "warehouse",
                "current_jobsite": None,
                "last_inspection_at": "2026-04-23",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        rollback = client.patch(
            "/api/v1/inventory/items/V48-000231",
            json={
                "status": "available",
                "location": "warehouse",
                "current_jobsite": None,
                "last_inspection_at": "2026-04-23",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    assert response.json()["status"] == "reserved"
    assert rollback.status_code == 200
    assert rollback.json()["status"] == "available"


def test_inventory_item_status_update_requires_write_permission() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "operario", "password": "Operario123*"})
        token = login.json()["access_token"]
        response = client.patch(
            "/api/v1/inventory/items/V48-000231",
            json={
                "status": "reserved",
                "location": "warehouse",
                "current_jobsite": None,
                "last_inspection_at": "2026-04-23",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 403


def test_contract_can_be_created_by_admin() -> None:
    from fastapi.testclient import TestClient

    from app.db import SessionLocal
    from app.main import app
    from app.models.domain import ContractOverviewModel

    contract_number = "ALQ-TEST-9001"
    created_contract = None

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        payload = {
            "contract_number": contract_number,
            "customer_name": "Cliente de Prueba SAS",
            "jobsite_name": "Obra Patio Sur",
            "billing_model": "monthly",
            "start_date": "2026-05-01",
            "end_date": "2026-06-01",
            "status": "draft",
            "monthly_value": 9500000,
            "deposit_value": 3000000,
        }
        response = client.post("/api/v1/contracts", json=payload, headers={"Authorization": f"Bearer {token}"})
        duplicate = client.post("/api/v1/contracts", json=payload, headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 201
    assert response.json()["contract_number"] == contract_number
    assert duplicate.status_code == 409

    db = SessionLocal()
    try:
        created_contract = (
            db.query(ContractOverviewModel)
            .filter(ContractOverviewModel.contract_number == contract_number)
            .one_or_none()
        )
        assert created_contract is not None
    finally:
        if created_contract is not None:
            db.delete(created_contract)
            db.commit()
        db.close()


def test_contract_creation_requires_write_permission() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "contabilidad", "password": "Conta123*"})
        token = login.json()["access_token"]
        response = client.post(
            "/api/v1/contracts",
            json={
                "contract_number": "ALQ-TEST-9002",
                "customer_name": "Cliente sin permiso",
                "jobsite_name": "Obra Norte",
                "billing_model": "monthly",
                "start_date": "2026-05-01",
                "end_date": "2026-06-01",
                "status": "draft",
                "monthly_value": 8000000,
                "deposit_value": 2500000,
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 403


def test_contract_status_can_be_updated_by_admin() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "Admin123*"})
        token = login.json()["access_token"]
        response = client.patch(
            "/api/v1/contracts/ALQ-2026-0142",
            json={"status": "closed"},
            headers={"Authorization": f"Bearer {token}"},
        )
        rollback = client.patch(
            "/api/v1/contracts/ALQ-2026-0142",
            json={"status": "active"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    assert response.json()["status"] == "closed"
    assert rollback.status_code == 200
    assert rollback.json()["status"] == "active"


def test_contract_status_update_requires_write_permission() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "contabilidad", "password": "Conta123*"})
        token = login.json()["access_token"]
        response = client.patch(
            "/api/v1/contracts/ALQ-2026-0142",
            json={"status": "closed"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 403
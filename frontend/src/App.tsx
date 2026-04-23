import { useEffect, useRef, useState } from 'react';

import { ContractsView } from './components/ContractsView';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { KitsView } from './components/KitsView';
import { MaintenanceView } from './components/MaintenanceView';
import { ModulePanel } from './components/ModulePanel';
import { SecurityView } from './components/SecurityView';
import { Sidebar } from './layout/Sidebar';
import type {
  AppView,
  AuditEventRecord,
  AuthenticatedUser,
  ContractCreatePayload,
  ContractRecord,
  ContractUpdatePayload,
  DashboardResponse,
  InventoryItemRecord,
  InventoryComponentSummaryRecord,
  InventoryItemUpdatePayload,
  KitRecord,
  KitReservationResponse,
  LoginResponse,
  MaintenanceRecord,
  ModuleCard,
  RoleRecord,
} from './types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1';
const TOKEN_STORAGE_KEY = 'andamios-invein-token';

const INITIAL_INVENTORY_FORM = {
  sku: 'RL-UI-01',
  serial: '',
  category: 'accessory',
  description: '',
  status: 'available',
  location: 'warehouse',
  current_jobsite: '',
  last_inspection_at: '',
};

const INITIAL_CONTRACT_FORM = {
  contract_number: '',
  customer_name: '',
  jobsite_name: '',
  billing_model: 'monthly',
  start_date: '2026-05-01',
  end_date: '2026-06-01',
  status: 'draft',
  monthly_value: '9500000',
  deposit_value: '3000000',
};

const INITIAL_MAINTENANCE_FORM = {
  work_order: '',
  serial: 'P19-000044',
  finding: '',
  action_taken: 'Pendiente de diagnostico',
  cost_charged_to_customer: '0',
  returned_at: '2026-04-23',
  next_due_review: '2026-05-15',
};

const VIEW_CONTENT: Record<AppView, { eyebrow: string; title: string; copy: string }> = {
  dashboard: {
    eyebrow: 'Centro de control industrial',
    title: 'Gestion integral de alquiler, venta y mantenimiento de andamios Ringlock.',
    copy:
      'El tablero concentra indicadores, actividad y modulos para decidir rapido sin perder trazabilidad por pieza.',
  },
  inventory: {
    eyebrow: 'Operacion de patio y bodega',
    title: 'Inventario con estado editable, filtros y alta directa por serial.',
    copy: 'Esta vista ejecuta el ciclo real de inventario: registrar, localizar, reservar y cambiar disponibilidad.',
  },
  kits: {
    eyebrow: 'Planeacion de armado',
    title: 'Kits operativos listos para evolucionar a reservas por componentes.',
    copy: 'La base ya expone disponibilidad e inventario persistente; esta superficie queda preparada para el siguiente corte.',
  },
  contracts: {
    eyebrow: 'Operacion comercial',
    title: 'Contratos persistentes con altas desde UI y seguimiento operativo.',
    copy: 'Aqui queda aislada la gestion comercial para seguir ampliando despacho, renovaciones y cierre contractual.',
  },
  maintenance: {
    eyebrow: 'Post-retorno',
    title: 'Mantenimiento operativo con foco en hallazgos, costos y liberacion de piezas.',
    copy: 'La plataforma ya muestra indicadores; el siguiente paso es abrir ordenes y consumir inventario reparable.',
  },
  finance: {
    eyebrow: 'Control financiero',
    title: 'Cartera, depositos y facturacion consolidados por contrato.',
    copy: 'La base del dashboard ya muestra cartera vencida; esta vista prepara reportes y acciones de recaudo.',
  },
  crm: {
    eyebrow: 'Relacion con obras',
    title: 'Clientes y frentes activos vinculados al ciclo operativo.',
    copy: 'La siguiente iteracion puede convertir obras y clientes en entidades editables dentro del ERP.',
  },
  security: {
    eyebrow: 'Gobierno y acceso',
    title: 'Permisos por modulo y accion con trazabilidad del operador.',
    copy: 'JWT y RBAC ya estan activos; esta vista resume el estado actual antes de profundizar en auditoria expandida.',
  },
};

const MODULE_VIEW_MAP: Partial<Record<AppView, string>> = {
  kits: 'Kits automaticos',
  maintenance: 'Mantenimiento',
  finance: 'Finanzas',
  crm: 'CRM de obras',
};

function formatApiError(detail: unknown): string {
  if (typeof detail === 'string') {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') {
          return item;
        }

        if (item && typeof item === 'object' && 'msg' in item) {
          return String(item.msg);
        }

        return 'Error de validacion en la solicitud.';
      })
      .join(' ');
  }

  if (detail && typeof detail === 'object' && 'msg' in detail) {
    return String(detail.msg);
  }

  return 'No fue posible procesar la solicitud.';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [inventoryItems, setInventoryItems] = useState<InventoryItemRecord[]>([]);
  const [inventoryComponentSummary, setInventoryComponentSummary] = useState<InventoryComponentSummaryRecord[]>([]);
  const [kits, setKits] = useState<KitRecord[]>([]);
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [credentials, setCredentials] = useState({ username: 'admin', password: 'Admin123*' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInventoryFormOpen, setIsInventoryFormOpen] = useState(false);
  const [inventoryForm, setInventoryForm] = useState(INITIAL_INVENTORY_FORM);
  const [inventoryFeedback, setInventoryFeedback] = useState<string | null>(null);
  const [isInventorySubmitting, setIsInventorySubmitting] = useState(false);
  const [isContractFormOpen, setIsContractFormOpen] = useState(false);
  const [contractForm, setContractForm] = useState(INITIAL_CONTRACT_FORM);
  const [contractFeedback, setContractFeedback] = useState<string | null>(null);
  const [isContractSubmitting, setIsContractSubmitting] = useState(false);
  const [contractDraftUpdates, setContractDraftUpdates] = useState<Record<string, ContractUpdatePayload>>({});
  const [contractUpdateFeedback, setContractUpdateFeedback] = useState<string | null>(null);
  const [updatingContractNumber, setUpdatingContractNumber] = useState<string | null>(null);
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState('all');
  const [inventorySourceFilter, setInventorySourceFilter] = useState<'all' | 'baseline' | 'manual'>('all');
  const [kitFeedback, setKitFeedback] = useState<string | null>(null);
  const [reservingKitCode, setReservingKitCode] = useState<string | null>(null);
  const [isMaintenanceFormOpen, setIsMaintenanceFormOpen] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState(INITIAL_MAINTENANCE_FORM);
  const [maintenanceFeedback, setMaintenanceFeedback] = useState<string | null>(null);
  const [isMaintenanceSubmitting, setIsMaintenanceSubmitting] = useState(false);
  const [releasingWorkOrder, setReleasingWorkOrder] = useState<string | null>(null);
  const [inventoryDraftUpdates, setInventoryDraftUpdates] = useState<Record<string, InventoryItemUpdatePayload>>({});
  const [inventoryUpdateFeedback, setInventoryUpdateFeedback] = useState<string | null>(null);
  const [updatingInventorySerial, setUpdatingInventorySerial] = useState<string | null>(null);
  const inventorySubmitLock = useRef(false);
  const contractSubmitLock = useRef(false);

  useEffect(() => {
    if (!token) {
      setDashboard(null);
      setCurrentUser(null);
      setInventoryItems([]);
      setInventoryComponentSummary([]);
      setKits([]);
      setContracts([]);
      setMaintenanceRecords([]);
      setAuditEvents([]);
      setRoles([]);
      return;
    }

    let isMounted = true;

    async function loadOperationalData() {
      try {
        const meResponse = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (meResponse.status === 401) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          if (isMounted) {
            setToken(null);
            setErrorMessage('La sesion expiro. Ingresa de nuevo.');
          }
          return;
        }

        if (!meResponse.ok) {
          throw new Error('No fue posible cargar el dashboard operativo.');
        }

        const userPayload = (await meResponse.json()) as AuthenticatedUser;
        const canReadInventory = userPayload.permissions.inventory?.includes('read') ?? false;
        const canReadContracts = userPayload.permissions.contracts?.includes('read') ?? false;
        const canReadMaintenance = userPayload.permissions.maintenance?.includes('read') ?? false;
        const canReadSecurity = userPayload.permissions.security?.includes('read') ?? false;

        const [dashboardResponse, inventoryResponse, inventoryComponentsResponse, kitsResponse, contractsResponse, maintenanceResponse, auditResponse, rolesResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/dashboard`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          canReadInventory
            ? fetch(`${API_BASE_URL}/inventory/items`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
          canReadInventory
            ? fetch(`${API_BASE_URL}/inventory/components`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
          canReadInventory
            ? fetch(`${API_BASE_URL}/kits`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
          canReadContracts
            ? fetch(`${API_BASE_URL}/contracts`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
          canReadMaintenance
            ? fetch(`${API_BASE_URL}/maintenance/records`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
          canReadSecurity
            ? fetch(`${API_BASE_URL}/security/audit-events`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
          canReadSecurity
            ? fetch(`${API_BASE_URL}/security/roles`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            : Promise.resolve(null),
        ]);

        const gatedResponses = [dashboardResponse, inventoryResponse, inventoryComponentsResponse, kitsResponse, contractsResponse, maintenanceResponse, auditResponse, rolesResponse].filter(
          (response): response is Response => response !== null,
        );

        if (gatedResponses.some((response) => !response.ok)) {
          throw new Error('No fue posible cargar el dashboard operativo.');
        }

        const [dashboardPayload, inventoryPayload, inventoryComponentsPayload, kitsPayload, contractsPayload, maintenancePayload, auditPayload, rolesPayload] = (await Promise.all([
          dashboardResponse.json(),
          inventoryResponse?.json() ?? Promise.resolve([]),
          inventoryComponentsResponse?.json() ?? Promise.resolve([]),
          kitsResponse?.json() ?? Promise.resolve([]),
          contractsResponse?.json() ?? Promise.resolve([]),
          maintenanceResponse?.json() ?? Promise.resolve([]),
          auditResponse?.json() ?? Promise.resolve([]),
          rolesResponse?.json() ?? Promise.resolve([]),
        ])) as [DashboardResponse, InventoryItemRecord[], InventoryComponentSummaryRecord[], KitRecord[], ContractRecord[], MaintenanceRecord[], AuditEventRecord[], RoleRecord[]];

        if (isMounted) {
          setCurrentUser(userPayload);
          setDashboard(dashboardPayload);
          setInventoryItems(inventoryPayload);
          setInventoryComponentSummary(inventoryComponentsPayload);
          setKits(kitsPayload);
          setContracts(contractsPayload);
          setMaintenanceRecords(maintenancePayload);
          setAuditEvents(auditPayload);
          setRoles(rolesPayload);
          setErrorMessage(null);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Error inesperado al cargar la API.');
        }
      }
    }

    void loadOperationalData();

    return () => {
      isMounted = false;
    };
  }, [token]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        throw new Error('Credenciales invalidas.');
      }

      const payload = (await response.json()) as LoginResponse;
      localStorage.setItem(TOKEN_STORAGE_KEY, payload.access_token);
      setToken(payload.access_token);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No fue posible iniciar sesion.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setDashboard(null);
    setCurrentUser(null);
    setInventoryItems([]);
    setInventoryComponentSummary([]);
    setKits([]);
    setContracts([]);
    setMaintenanceRecords([]);
    setAuditEvents([]);
    setRoles([]);
    setIsInventoryFormOpen(false);
    setInventoryFeedback(null);
    setInventoryUpdateFeedback(null);
    setIsContractFormOpen(false);
    setContractFeedback(null);
    setContractUpdateFeedback(null);
    setIsMaintenanceFormOpen(false);
    setMaintenanceFeedback(null);
    setActiveView('dashboard');
  }

  const canCreateInventoryItem = currentUser?.permissions.inventory?.includes('write') ?? false;
  const canCreateContract = currentUser?.permissions.contracts?.includes('write') ?? false;
  const canWriteMaintenance = currentUser?.permissions.maintenance?.includes('write') ?? false;
  const canReserveKits =
    currentUser?.permissions.inventory?.includes('dispatch') || currentUser?.permissions.inventory?.includes('write') || false;

  async function reloadOperationalData(activeToken: string) {
    const meResponse = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${activeToken}` },
    });

    if (!meResponse.ok) {
      throw new Error('No fue posible refrescar el dashboard operativo.');
    }

    const userPayload = (await meResponse.json()) as AuthenticatedUser;
    const canReadInventory = userPayload.permissions.inventory?.includes('read') ?? false;
    const canReadContracts = userPayload.permissions.contracts?.includes('read') ?? false;
    const canReadMaintenance = userPayload.permissions.maintenance?.includes('read') ?? false;
    const canReadSecurity = userPayload.permissions.security?.includes('read') ?? false;

    const [dashboardResponse, inventoryResponse, inventoryComponentsResponse, kitsResponse, contractsResponse, maintenanceResponse, auditResponse, rolesResponse] = await Promise.all([
      fetch(`${API_BASE_URL}/dashboard`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      }),
      canReadInventory
        ? fetch(`${API_BASE_URL}/inventory/items`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
      canReadInventory
        ? fetch(`${API_BASE_URL}/inventory/components`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
      canReadInventory
        ? fetch(`${API_BASE_URL}/kits`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
      canReadContracts
        ? fetch(`${API_BASE_URL}/contracts`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
      canReadMaintenance
        ? fetch(`${API_BASE_URL}/maintenance/records`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
      canReadSecurity
        ? fetch(`${API_BASE_URL}/security/audit-events`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
      canReadSecurity
        ? fetch(`${API_BASE_URL}/security/roles`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        : Promise.resolve(null),
    ]);

    const gatedResponses = [dashboardResponse, inventoryResponse, inventoryComponentsResponse, kitsResponse, contractsResponse, maintenanceResponse, auditResponse, rolesResponse].filter(
      (response): response is Response => response !== null,
    );

    if (gatedResponses.some((response) => !response.ok)) {
      throw new Error('No fue posible refrescar el dashboard operativo.');
    }

    const [dashboardPayload, inventoryPayload, inventoryComponentsPayload, kitsPayload, contractsPayload, maintenancePayload, auditPayload, rolesPayload] = (await Promise.all([
      dashboardResponse.json(),
      inventoryResponse?.json() ?? Promise.resolve([]),
      inventoryComponentsResponse?.json() ?? Promise.resolve([]),
      kitsResponse?.json() ?? Promise.resolve([]),
      contractsResponse?.json() ?? Promise.resolve([]),
      maintenanceResponse?.json() ?? Promise.resolve([]),
      auditResponse?.json() ?? Promise.resolve([]),
      rolesResponse?.json() ?? Promise.resolve([]),
    ])) as [DashboardResponse, InventoryItemRecord[], InventoryComponentSummaryRecord[], KitRecord[], ContractRecord[], MaintenanceRecord[], AuditEventRecord[], RoleRecord[]];

    setCurrentUser(userPayload);
    setDashboard(dashboardPayload);
    setInventoryItems(inventoryPayload);
    setInventoryComponentSummary(inventoryComponentsPayload);
    setKits(kitsPayload);
    setContracts(contractsPayload);
    setMaintenanceRecords(maintenancePayload);
    setAuditEvents(auditPayload);
    setRoles(rolesPayload);
  }

  async function handleInventorySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || inventorySubmitLock.current) {
      return;
    }

    inventorySubmitLock.current = true;
    setIsInventorySubmitting(true);
    setInventoryFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/inventory/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...inventoryForm,
          current_jobsite: inventoryForm.current_jobsite || null,
          last_inspection_at: inventoryForm.last_inspection_at || null,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      await reloadOperationalData(token);
      setInventoryForm({
        ...INITIAL_INVENTORY_FORM,
        serial: '',
        description: '',
        last_inspection_at: '',
      });
      setIsInventoryFormOpen(false);
      setInventoryFeedback('Pieza registrada y dashboard actualizado.');
    } catch (error) {
      setInventoryFeedback(error instanceof Error ? error.message : 'Error inesperado al registrar inventario.');
    } finally {
      inventorySubmitLock.current = false;
      setIsInventorySubmitting(false);
    }
  }

  async function handleContractSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || contractSubmitLock.current) {
      return;
    }

    contractSubmitLock.current = true;
    setIsContractSubmitting(true);
    setContractFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/contracts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...contractForm,
          monthly_value: Number(contractForm.monthly_value),
          deposit_value: Number(contractForm.deposit_value),
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      await reloadOperationalData(token);
      setContractForm(INITIAL_CONTRACT_FORM);
      setIsContractFormOpen(false);
      setContractFeedback('Contrato registrado y tablero actualizado.');
    } catch (error) {
      setContractFeedback(error instanceof Error ? error.message : 'Error inesperado al registrar el contrato.');
    } finally {
      contractSubmitLock.current = false;
      setIsContractSubmitting(false);
    }
  }

  function getContractDraft(contract: ContractRecord): ContractUpdatePayload {
    return contractDraftUpdates[contract.contract_number] ?? {
      status: contract.status,
    };
  }

  function updateContractDraft(contractNumber: string, patch: Partial<ContractUpdatePayload>) {
    setContractDraftUpdates((current) => {
      const base = current[contractNumber] ?? {
        status: 'draft' as ContractRecord['status'],
      };

      return {
        ...current,
        [contractNumber]: {
          ...base,
          ...patch,
        },
      };
    });
  }

  async function handleContractStatusUpdate(contractNumber: string) {
    if (!token) {
      return;
    }

    const contract = contracts.find((entry) => entry.contract_number === contractNumber);
    if (!contract) {
      return;
    }

    const draft = getContractDraft(contract);
    setUpdatingContractNumber(contractNumber);
    setContractUpdateFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/contracts/${contractNumber}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      await reloadOperationalData(token);
      setContractDraftUpdates((current) => {
        const next = { ...current };
        delete next[contractNumber];
        return next;
      });
      setContractUpdateFeedback(`Estado actualizado para ${contractNumber}.`);
    } catch (error) {
      setContractUpdateFeedback(error instanceof Error ? error.message : 'No fue posible actualizar el contrato.');
    } finally {
      setUpdatingContractNumber(null);
    }
  }

  function getInventoryDraft(item: InventoryItemRecord): InventoryItemUpdatePayload {
    return inventoryDraftUpdates[item.serial] ?? {
      status: item.status,
      location: item.location,
      current_jobsite: item.current_jobsite,
      last_inspection_at: item.last_inspection_at,
    };
  }

  function updateInventoryDraft(serial: string, patch: Partial<InventoryItemUpdatePayload>) {
    setInventoryDraftUpdates((current) => {
      const base = current[serial] ?? {
        status: 'available' as InventoryItemRecord['status'],
        location: 'warehouse' as InventoryItemRecord['location'],
        current_jobsite: null,
        last_inspection_at: null,
      };

      return {
        ...current,
        [serial]: {
          ...base,
          ...patch,
        },
      };
    });
  }

  async function handleInventoryStatusUpdate(serial: string) {
    if (!token) {
      return;
    }

    const item = inventoryItems.find((entry) => entry.serial === serial);
    if (!item) {
      return;
    }

    const draft = getInventoryDraft(item);
    setUpdatingInventorySerial(serial);
    setInventoryUpdateFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/inventory/items/${serial}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      await reloadOperationalData(token);
      setInventoryDraftUpdates((current) => {
        const next = { ...current };
        delete next[serial];
        return next;
      });
      setInventoryUpdateFeedback(`Estado actualizado para ${serial}.`);
    } catch (error) {
      setInventoryUpdateFeedback(error instanceof Error ? error.message : 'No fue posible actualizar la pieza.');
    } finally {
      setUpdatingInventorySerial(null);
    }
  }

  async function handleKitReservation(code: string, contractPayload?: ContractCreatePayload) {
    if (!token) {
      return;
    }

    setReservingKitCode(code);
    setKitFeedback(null);

    try {
      const headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
      };
      const requestInit: RequestInit = {
        method: 'POST',
        headers,
      };

      if (contractPayload) {
        headers['Content-Type'] = 'application/json';
        requestInit.body = JSON.stringify({ contract: contractPayload });
      }

      const response = await fetch(`${API_BASE_URL}/kits/${code}/reserve`, {
        ...requestInit,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      const payload = (await response.json()) as KitReservationResponse;
      await reloadOperationalData(token);
      setKitFeedback(
        `${payload.message}${payload.contract_number ? ` Contrato: ${payload.contract_number}.` : ''} Seriales: ${payload.reserved_serials.join(', ')}.`,
      );
      setActiveView('kits');
    } catch (error) {
      setKitFeedback(error instanceof Error ? error.message : 'No fue posible reservar el kit.');
    } finally {
      setReservingKitCode(null);
    }
  }

  async function handleMaintenanceSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setIsMaintenanceSubmitting(true);
    setMaintenanceFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/maintenance/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...maintenanceForm,
          cost_charged_to_customer: Number(maintenanceForm.cost_charged_to_customer),
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      await reloadOperationalData(token);
      setMaintenanceForm(INITIAL_MAINTENANCE_FORM);
      setIsMaintenanceFormOpen(false);
      setMaintenanceFeedback('Orden creada y pieza enviada a mantenimiento.');
      setActiveView('maintenance');
    } catch (error) {
      setMaintenanceFeedback(error instanceof Error ? error.message : 'No fue posible crear la orden de mantenimiento.');
    } finally {
      setIsMaintenanceSubmitting(false);
    }
  }

  async function handleMaintenanceRelease(workOrder: string) {
    if (!token) {
      return;
    }

    setReleasingWorkOrder(workOrder);
    setMaintenanceFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/maintenance/records/${workOrder}/release`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action_taken: 'Liberada desde el panel de mantenimiento.',
          last_inspection_at: new Date().toISOString().slice(0, 10),
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
        throw new Error(formatApiError(payload?.detail));
      }

      await reloadOperationalData(token);
      setMaintenanceFeedback(`Orden ${workOrder} liberada y pieza disponible de nuevo.`);
    } catch (error) {
      setMaintenanceFeedback(error instanceof Error ? error.message : 'No fue posible liberar la pieza.');
    } finally {
      setReleasingWorkOrder(null);
    }
  }

  const modules: ModuleCard[] = (dashboard?.modules ?? []).map((module) => ({
    title: module.title,
    description: module.description,
    primaryAction: module.primary_action,
    secondaryAction: module.secondary_action,
    items: module.items,
  }));

  const filteredInventoryItems = inventoryItems.filter((item) => {
    const matchesStatus = inventoryStatusFilter === 'all' || item.status === inventoryStatusFilter;
    const matchesSource = inventorySourceFilter === 'all' || item.source === inventorySourceFilter;
    const searchTerm = inventorySearch.trim().toLowerCase();
    const matchesSearch =
      searchTerm.length === 0 ||
      item.serial.toLowerCase().includes(searchTerm) ||
      item.sku.toLowerCase().includes(searchTerm) ||
      item.description.toLowerCase().includes(searchTerm);

    return matchesStatus && matchesSource && matchesSearch;
  });

  const activeViewContent = VIEW_CONTENT[activeView];
  const currentModule = activeView === 'security'
    ? null
    : modules.find((module) => module.title === MODULE_VIEW_MAP[activeView]);

  if (!token) {
    return (
      <div className="auth-shell">
        <section className="auth-panel">
          <p className="eyebrow">Acceso seguro</p>
          <h1>ERP Ringlock</h1>
          <p className="auth-copy">
            Inicia sesion para operar inventario, contratos, finanzas y auditoria segun tu rol.
          </p>

          <form className="auth-form" onSubmit={handleLogin}>
            <label>
              Usuario
              <input
                value={credentials.username}
                onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))}
              />
            </label>

            <label>
              Clave
              <input
                type="password"
                value={credentials.password}
                onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))}
              />
            </label>

            <button className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? 'Validando acceso...' : 'Ingresar'}
            </button>
          </form>

          {errorMessage ? <p className="auth-error">{errorMessage}</p> : null}

          <div className="auth-hint">
            <strong>Usuarios semilla</strong>
            <span>admin / Admin123*</span>
            <span>operario / Operario123*</span>
            <span>contabilidad / Conta123*</span>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="shell">
      <Sidebar activeView={activeView} onSelect={setActiveView} />

      <main className="content">
        <section className="hero-panel">
          <div>
            <p className="eyebrow">{activeViewContent.eyebrow}</p>
            <h2>{activeViewContent.title}</h2>
            <p className="hero-copy">{activeViewContent.copy}</p>
          </div>

          <div className="hero-actions">
            {currentUser ? <span className="user-pill">{currentUser.full_name} · {currentUser.role_code}</span> : null}
            {canCreateInventoryItem ? (
              <button
                className="primary-button"
                onClick={() => {
                  setActiveView('inventory');
                  setIsInventoryFormOpen(true);
                }}
              >
                Registrar pieza
              </button>
            ) : null}
            {canCreateContract ? (
              <button
                className="primary-button"
                onClick={() => {
                  setActiveView('contracts');
                  setIsContractFormOpen(true);
                }}
              >
                Nuevo alquiler
              </button>
            ) : (
              <button className="primary-button">Nuevo alquiler</button>
            )}
            <button className="ghost-button" onClick={handleLogout}>Cerrar sesion</button>
            <button className="ghost-button" onClick={() => setActiveView('kits')}>Simular Torre 2x3</button>
          </div>
        </section>

        {canCreateInventoryItem && isInventoryFormOpen ? (
          <section className="entry-panel">
            <div className="entry-panel__header">
              <div>
                <p className="eyebrow">Operacion directa</p>
                <h3>Alta de pieza de inventario</h3>
              </div>
              <span className="user-pill">Permiso inventory.write</span>
            </div>

            <form className="entry-form" onSubmit={handleInventorySubmit}>
              <label>
                SKU
                <input
                  value={inventoryForm.sku}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, sku: event.target.value }))}
                />
              </label>

              <label>
                Serial
                <input
                  value={inventoryForm.serial}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, serial: event.target.value }))}
                />
              </label>

              <label>
                Categoria
                <select
                  value={inventoryForm.category}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, category: event.target.value }))}
                >
                  <option value="vertical">Vertical</option>
                  <option value="horizontal">Horizontal</option>
                  <option value="platform">Plataforma</option>
                  <option value="accessory">Accesorio</option>
                </select>
              </label>

              <label>
                Estado
                <select
                  value={inventoryForm.status}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, status: event.target.value }))}
                >
                  <option value="available">Disponible</option>
                  <option value="reserved">Reservado</option>
                  <option value="onsite">En obra</option>
                  <option value="inspection">Inspeccion</option>
                  <option value="maintenance">Mantenimiento</option>
                  <option value="retired">Retirado</option>
                </select>
              </label>

              <label className="entry-form__full">
                Descripcion
                <input
                  value={inventoryForm.description}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, description: event.target.value }))}
                />
              </label>

              <label>
                Ubicacion
                <select
                  value={inventoryForm.location}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, location: event.target.value }))}
                >
                  <option value="warehouse">Bodega</option>
                  <option value="jobsite">Obra</option>
                  <option value="transit">Transito</option>
                </select>
              </label>

              <label>
                Obra actual
                <input
                  value={inventoryForm.current_jobsite}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, current_jobsite: event.target.value }))}
                />
              </label>

              <label>
                Ultima inspeccion
                <input
                  type="date"
                  value={inventoryForm.last_inspection_at}
                  onChange={(event) => setInventoryForm((current) => ({ ...current, last_inspection_at: event.target.value }))}
                />
              </label>

              <div className="entry-form__actions entry-form__full">
                <button className="primary-button" disabled={isInventorySubmitting}>
                  {isInventorySubmitting ? 'Registrando...' : 'Guardar pieza'}
                </button>
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    setInventoryForm(INITIAL_INVENTORY_FORM);
                    setInventoryFeedback(null);
                  }}
                >
                  Limpiar
                </button>
              </div>
            </form>

            {inventoryFeedback ? <p className="entry-feedback">{inventoryFeedback}</p> : null}
          </section>
        ) : null}

        {canCreateContract && isContractFormOpen ? (
          <section className="entry-panel contract-panel">
            <div className="entry-panel__header">
              <div>
                <p className="eyebrow">Operacion comercial</p>
                <h3>Alta de contrato</h3>
              </div>
              <span className="user-pill">Permiso contracts.write</span>
            </div>

            <form className="entry-form" onSubmit={handleContractSubmit}>
              <label>
                Numero
                <input
                  value={contractForm.contract_number}
                  onChange={(event) => setContractForm((current) => ({ ...current, contract_number: event.target.value }))}
                />
              </label>

              <label>
                Cliente
                <input
                  value={contractForm.customer_name}
                  onChange={(event) => setContractForm((current) => ({ ...current, customer_name: event.target.value }))}
                />
              </label>

              <label>
                Obra
                <input
                  value={contractForm.jobsite_name}
                  onChange={(event) => setContractForm((current) => ({ ...current, jobsite_name: event.target.value }))}
                />
              </label>

              <label>
                Modelo de cobro
                <select
                  value={contractForm.billing_model}
                  onChange={(event) => setContractForm((current) => ({ ...current, billing_model: event.target.value }))}
                >
                  <option value="monthly">Mensual</option>
                  <option value="weekly">Semanal</option>
                  <option value="sale">Venta</option>
                </select>
              </label>

              <label>
                Inicio
                <input
                  type="date"
                  value={contractForm.start_date}
                  onChange={(event) => setContractForm((current) => ({ ...current, start_date: event.target.value }))}
                />
              </label>

              <label>
                Fin
                <input
                  type="date"
                  value={contractForm.end_date}
                  onChange={(event) => setContractForm((current) => ({ ...current, end_date: event.target.value }))}
                />
              </label>

              <label>
                Estado
                <select
                  value={contractForm.status}
                  onChange={(event) => setContractForm((current) => ({ ...current, status: event.target.value }))}
                >
                  <option value="draft">Borrador</option>
                  <option value="active">Activo</option>
                  <option value="closed">Cerrado</option>
                </select>
              </label>

              <label>
                Canon mensual
                <input
                  value={contractForm.monthly_value}
                  onChange={(event) => setContractForm((current) => ({ ...current, monthly_value: event.target.value }))}
                />
              </label>

              <label>
                Deposito
                <input
                  value={contractForm.deposit_value}
                  onChange={(event) => setContractForm((current) => ({ ...current, deposit_value: event.target.value }))}
                />
              </label>

              <div className="entry-form__actions entry-form__full">
                <button className="primary-button" disabled={isContractSubmitting}>
                  {isContractSubmitting ? 'Registrando...' : 'Guardar contrato'}
                </button>
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    setContractForm(INITIAL_CONTRACT_FORM);
                    setContractFeedback(null);
                  }}
                >
                  Limpiar
                </button>
              </div>
            </form>

            {contractFeedback ? <p className="entry-feedback">{contractFeedback}</p> : null}
          </section>
        ) : null}

        {!dashboard && !errorMessage ? (
          <section className="status-panel">Cargando datos operativos desde la API...</section>
        ) : null}

        {errorMessage ? <section className="status-panel error">{errorMessage}</section> : null}

        {activeView === 'dashboard' ? (
          <DashboardView
            dashboard={dashboard}
            inventoryItems={inventoryItems}
            contracts={contracts}
            modules={modules}
          />
        ) : null}

        {activeView === 'inventory' ? (
          <InventoryView
            canCreateInventoryItem={canCreateInventoryItem}
            isInventoryFormOpen={isInventoryFormOpen}
            setIsInventoryFormOpen={setIsInventoryFormOpen}
            inventoryForm={inventoryForm}
            setInventoryForm={setInventoryForm}
            initialInventoryForm={INITIAL_INVENTORY_FORM}
            handleInventorySubmit={handleInventorySubmit}
            inventoryFeedback={inventoryFeedback}
            isInventorySubmitting={isInventorySubmitting}
            inventorySearch={inventorySearch}
            setInventorySearch={setInventorySearch}
            inventoryStatusFilter={inventoryStatusFilter}
            setInventoryStatusFilter={setInventoryStatusFilter}
            inventorySourceFilter={inventorySourceFilter}
            setInventorySourceFilter={setInventorySourceFilter}
            inventoryComponentSummary={inventoryComponentSummary}
            filteredInventoryItems={filteredInventoryItems}
            getInventoryDraft={getInventoryDraft}
            updateInventoryDraft={updateInventoryDraft}
            handleInventoryStatusUpdate={handleInventoryStatusUpdate}
            updatingInventorySerial={updatingInventorySerial}
            inventoryUpdateFeedback={inventoryUpdateFeedback}
            clearInventoryFormFeedback={() => setInventoryFeedback(null)}
          />
        ) : null}

        {activeView === 'contracts' ? (
          <ContractsView
            canCreateContract={canCreateContract}
            isContractFormOpen={isContractFormOpen}
            setIsContractFormOpen={setIsContractFormOpen}
            contractForm={contractForm}
            setContractForm={setContractForm}
            initialContractForm={INITIAL_CONTRACT_FORM}
            handleContractSubmit={handleContractSubmit}
            contractFeedback={contractFeedback}
            isContractSubmitting={isContractSubmitting}
            contracts={contracts}
            clearContractFormFeedback={() => setContractFeedback(null)}
            getContractDraft={getContractDraft}
            updateContractDraft={updateContractDraft}
            handleContractStatusUpdate={handleContractStatusUpdate}
            updatingContractNumber={updatingContractNumber}
            contractUpdateFeedback={contractUpdateFeedback}
          />
        ) : null}

        {activeView === 'kits' ? (
          <KitsView
            kits={kits}
            canReserveKits={canReserveKits}
            canCreateContract={canCreateContract}
            reserveKit={handleKitReservation}
            reservingKitCode={reservingKitCode}
            kitFeedback={kitFeedback}
          />
        ) : null}

        {activeView === 'maintenance' ? (
          <MaintenanceView
            canWriteMaintenance={canWriteMaintenance}
            isMaintenanceFormOpen={isMaintenanceFormOpen}
            setIsMaintenanceFormOpen={setIsMaintenanceFormOpen}
            maintenanceForm={maintenanceForm}
            setMaintenanceForm={setMaintenanceForm}
            initialMaintenanceForm={INITIAL_MAINTENANCE_FORM}
            handleMaintenanceSubmit={handleMaintenanceSubmit}
            maintenanceFeedback={maintenanceFeedback}
            isMaintenanceSubmitting={isMaintenanceSubmitting}
            maintenanceRecords={maintenanceRecords}
            releasingWorkOrder={releasingWorkOrder}
            handleMaintenanceRelease={handleMaintenanceRelease}
          />
        ) : null}

        {activeView === 'security' ? (
          <SecurityView auditEvents={auditEvents} roles={roles} />
        ) : null}

        {activeView !== 'dashboard' && activeView !== 'inventory' && activeView !== 'contracts' && activeView !== 'kits' && activeView !== 'maintenance' && activeView !== 'security' ? (
          <section className="workspace-placeholder">
            <article className="workspace-placeholder__lead">
              <p className="eyebrow">Superficie preparada</p>
              <h3>{currentModule?.title ?? 'Seguridad y permisos'}</h3>
              <p>
                {currentModule?.description ?? 'El backend ya aplica permisos por modulo y accion; falta abrir la administracion visual de roles y auditoria.'}
              </p>
            </article>

            {currentModule ? <ModulePanel module={currentModule} /> : null}

            <article className="workspace-summary-card">
              <p className="eyebrow">Siguiente iteracion</p>
              <h3>Base funcional ya resuelta</h3>
              <p>
                Esta vista ya navega de forma real y queda lista para crecer sobre la API persistente sin seguir cargando App.tsx.
              </p>
            </article>
          </section>
        ) : null}
      </main>
    </div>
  );
}
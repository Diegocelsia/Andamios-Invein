import type { Metric, ModuleCard, TimelineItem } from './types';

export const metrics: Metric[] = [
  {
    label: 'Utilizacion del inventario',
    value: '63.0%',
    change: '+4.2% frente al mes anterior',
    tone: 'accent',
  },
  {
    label: 'Contratos activos',
    value: '128',
    change: '17 prorrogas pendientes',
    tone: 'warning',
  },
  {
    label: 'Facturas vencidas',
    value: '$19.35M',
    change: '6 documentos requieren gestion',
    tone: 'danger',
  },
  {
    label: 'Activos en mantenimiento',
    value: '186',
    change: '24 regresaron hoy',
    tone: 'warning',
  },
];

export const modules: ModuleCard[] = [
  {
    title: 'Inventario dinamico',
    description: 'Controla trazabilidad por pieza, estados operativos y ubicacion bodega/obra/transito.',
    primaryAction: 'Ver stock critico',
    secondaryAction: 'Registrar movimiento',
    items: ['Verticales', 'Horizontales', 'Plataformas', 'Accesorios'],
  },
  {
    title: 'Kits automáticos',
    description: 'Arma torres y configuraciones Ringlock con validacion de disponibilidad y reserva inmediata.',
    primaryAction: 'Crear kit',
    secondaryAction: 'Simular Torre 2x3',
    items: ['Desglose de componentes', 'Disponibilidad', 'Descuento de inventario'],
  },
  {
    title: 'Contratos y alquiler',
    description: 'Gestiona alquileres, actas, prorrogas y cobro diario, mensual o personalizado.',
    primaryAction: 'Nuevo contrato',
    secondaryAction: 'Ver actas digitales',
    items: ['Contrato', 'Despacho', 'Devolucion'],
  },
  {
    title: 'Mantenimiento',
    description: 'Conserva hoja de vida, costos post-retorno y alertas por hallazgos tecnicos.',
    primaryAction: 'Abrir orden',
    secondaryAction: 'Programar revision',
    items: ['Hallazgos', 'Costos', 'Alertas'],
  },
  {
    title: 'Finanzas',
    description: 'Separa venta y alquiler, controla depositos y consolida cartera con recurrencia.',
    primaryAction: 'Emitir factura',
    secondaryAction: 'Ver cartera',
    items: ['MRR', 'Depositos', 'Reportes'],
  },
  {
    title: 'CRM de obras',
    description: 'Relaciona clientes, ubicaciones y comportamiento comercial por obra y ciudad.',
    primaryAction: 'Crear cliente',
    secondaryAction: 'Ver mapa de obras',
    items: ['Clientes', 'Obras', 'Historial'],
  },
];

export const timeline: TimelineItem[] = [
  {
    time: '08:30',
    title: 'Contrato ALQ-2026-0142 aprobado',
    detail: 'Constructora Horizonte SAS confirmo alquiler mensual para Obra Puente Norte.',
    state: 'ok',
  },
  {
    time: '10:15',
    title: 'Retorno con observaciones',
    detail: '12 plataformas regresaron a bodega y 2 quedaron marcadas para inspeccion.',
    state: 'warning',
  },
  {
    time: '12:00',
    title: 'Cartera vencida supero umbral',
    detail: 'Se activo alerta para contabilidad por acumulado vencido superior a $15M.',
    state: 'danger',
  },
];
import { ModulePanel } from './ModulePanel';
import { StatCard } from './StatCard';
import type { ContractRecord, DashboardResponse, InventoryItemRecord, ModuleCard } from '../types';

type DashboardViewProps = {
  dashboard: DashboardResponse | null;
  inventoryItems: InventoryItemRecord[];
  contracts: ContractRecord[];
  modules: ModuleCard[];
};

export function DashboardView({ dashboard, inventoryItems, contracts, modules }: DashboardViewProps) {
  const availableInventory = inventoryItems.filter((item) => item.status === 'available').length;
  const reservedInventory = inventoryItems.filter((item) => item.status === 'reserved').length;
  const manualInventory = inventoryItems.filter((item) => item.source === 'manual').length;
  const activeContracts = contracts.filter((contract) => contract.status === 'active').length;

  return (
    <>
      <section className="stats-grid">
        {(dashboard?.metrics ?? []).map((metric) => (
          <StatCard key={metric.label} metric={metric} />
        ))}
      </section>

      <section className="workspace-summary-grid">
        <article className="workspace-summary-card">
          <p className="eyebrow">Operacion viva</p>
          <h3>Inventario comprometible</h3>
          <strong>{availableInventory}</strong>
          <p>{reservedInventory} piezas reservadas y listas para despacho.</p>
        </article>

        <article className="workspace-summary-card">
          <p className="eyebrow">Comercial</p>
          <h3>Contratos en curso</h3>
          <strong>{activeContracts}</strong>
          <p>{contracts.length} contratos persistidos entre borradores y activos.</p>
        </article>

        <article className="workspace-summary-card">
          <p className="eyebrow">Control maestro</p>
          <h3>Piezas fuera de baseline</h3>
          <strong>{manualInventory}</strong>
          <p>Inventario manual o historico que no pertenece a la base oficial de 3775 piezas.</p>
        </article>
      </section>

      <section className="content-grid">
        <div className="modules-grid">
          {modules.map((module) => (
            <ModulePanel key={module.title} module={module} />
          ))}
        </div>

        <aside className="activity-panel">
          <div className="activity-panel__header">
            <div>
              <p className="eyebrow">Actividad del dia</p>
              <h3>Auditoria operativa</h3>
            </div>
            <button className="ghost-button">Ver log completo</button>
          </div>

          <div className="timeline">
            {(dashboard?.timeline ?? []).map((event) => (
              <article key={`${event.time}-${event.title}`} className={`timeline-item ${event.state}`}>
                <span>{event.time}</span>
                <div>
                  <strong>{event.title}</strong>
                  <p>{event.detail}</p>
                </div>
              </article>
            ))}
          </div>

          <section className="process-card">
            <p className="eyebrow">Flujo sugerido</p>
            <h4>Alquiler Torre 2x3</h4>
            <ol>
              <li>Seleccionar kit y validar stock por componente.</li>
              <li>Reservar piezas y generar contrato con deposito.</li>
              <li>Emitir acta de entrega y salida a obra.</li>
              <li>Registrar retorno, inspeccion y mantenimiento.</li>
              <li>Liquidar facturacion y cierre financiero.</li>
            </ol>
          </section>
        </aside>
      </section>
    </>
  );
}
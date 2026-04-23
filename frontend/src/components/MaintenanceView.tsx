import type { MaintenanceRecord } from '../types';

type MaintenanceFormState = {
  work_order: string;
  serial: string;
  finding: string;
  action_taken: string;
  cost_charged_to_customer: string;
  returned_at: string;
  next_due_review: string;
};

type MaintenanceViewProps = {
  canWriteMaintenance: boolean;
  isMaintenanceFormOpen: boolean;
  setIsMaintenanceFormOpen: (value: boolean | ((current: boolean) => boolean)) => void;
  maintenanceForm: MaintenanceFormState;
  setMaintenanceForm: (value: MaintenanceFormState | ((current: MaintenanceFormState) => MaintenanceFormState)) => void;
  initialMaintenanceForm: MaintenanceFormState;
  handleMaintenanceSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  maintenanceFeedback: string | null;
  isMaintenanceSubmitting: boolean;
  maintenanceRecords: MaintenanceRecord[];
  releasingWorkOrder: string | null;
  handleMaintenanceRelease: (workOrder: string) => Promise<void>;
};

export function MaintenanceView({
  canWriteMaintenance,
  isMaintenanceFormOpen,
  setIsMaintenanceFormOpen,
  maintenanceForm,
  setMaintenanceForm,
  initialMaintenanceForm,
  handleMaintenanceSubmit,
  maintenanceFeedback,
  isMaintenanceSubmitting,
  maintenanceRecords,
  releasingWorkOrder,
  handleMaintenanceRelease,
}: MaintenanceViewProps) {
  const openOrders = maintenanceRecords.filter((record) => record.item_status !== 'available').length;

  return (
    <>
      {canWriteMaintenance ? (
        <section className="workspace-toolbar">
          <button className="primary-button" onClick={() => setIsMaintenanceFormOpen((current) => !current)}>
            {isMaintenanceFormOpen ? 'Ocultar orden' : 'Abrir orden'}
          </button>
          <span className="user-pill">{openOrders} ordenes con pieza aun en mantenimiento</span>
        </section>
      ) : null}

      {canWriteMaintenance && isMaintenanceFormOpen ? (
        <section className="entry-panel">
          <div className="entry-panel__header">
            <div>
              <p className="eyebrow">Post-retorno</p>
              <h3>Apertura de orden de mantenimiento</h3>
            </div>
            <span className="user-pill">Permiso maintenance.write</span>
          </div>

          <form className="entry-form" onSubmit={handleMaintenanceSubmit}>
            <label>
              Orden
              <input
                value={maintenanceForm.work_order}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, work_order: event.target.value }))}
              />
            </label>

            <label>
              Serial
              <input
                value={maintenanceForm.serial}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, serial: event.target.value }))}
              />
            </label>

            <label>
              Retorno
              <input
                type="date"
                value={maintenanceForm.returned_at}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, returned_at: event.target.value }))}
              />
            </label>

            <label>
              Proxima revision
              <input
                type="date"
                value={maintenanceForm.next_due_review}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, next_due_review: event.target.value }))}
              />
            </label>

            <label className="entry-form__full">
              Hallazgo
              <input
                value={maintenanceForm.finding}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, finding: event.target.value }))}
              />
            </label>

            <label className="entry-form__full">
              Accion tomada
              <input
                value={maintenanceForm.action_taken}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, action_taken: event.target.value }))}
              />
            </label>

            <label>
              Costo
              <input
                value={maintenanceForm.cost_charged_to_customer}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, cost_charged_to_customer: event.target.value }))}
              />
            </label>

            <div className="entry-form__actions entry-form__full">
              <button className="primary-button" disabled={isMaintenanceSubmitting}>
                {isMaintenanceSubmitting ? 'Guardando...' : 'Crear orden'}
              </button>
              <button
                className="ghost-button"
                type="button"
                onClick={() => setMaintenanceForm(initialMaintenanceForm)}
              >
                Limpiar
              </button>
            </div>
          </form>

          {maintenanceFeedback ? <p className="entry-feedback">{maintenanceFeedback}</p> : null}
        </section>
      ) : null}

      <section className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Taller</p>
            <h3>Ordenes y liberacion de piezas</h3>
          </div>
          <span className="user-pill">{maintenanceRecords.length} ordenes</span>
        </div>

        <div className="data-list data-list--tall">
          {maintenanceRecords.map((record) => (
            <article key={record.work_order} className="data-row">
              <div>
                <strong>{record.work_order}</strong>
                <p>{record.serial} · {record.finding}</p>
                <p>{record.action_taken}</p>
              </div>
              <div className="data-row__meta data-row__meta--stacked">
                <span>${record.cost_charged_to_customer.toLocaleString('es-CO')}</span>
                <span>Retorno {record.returned_at}</span>
                <span>Revision {record.next_due_review}</span>
                <span className={`status-pill ${record.item_status}`}>{record.item_status}</span>
              </div>
              {canWriteMaintenance && record.releasable ? (
                <div className="data-row__editor">
                  <button
                    className="ghost-button"
                    onClick={() => void handleMaintenanceRelease(record.work_order)}
                    disabled={releasingWorkOrder === record.work_order}
                  >
                    {releasingWorkOrder === record.work_order ? 'Liberando...' : 'Liberar pieza'}
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>

        {maintenanceFeedback ? <p className="entry-feedback">{maintenanceFeedback}</p> : null}
      </section>
    </>
  );
}
import type { InventoryComponentSummaryRecord, InventoryItemRecord, InventoryItemUpdatePayload } from '../types';

type InventoryFormState = {
  sku: string;
  serial: string;
  category: string;
  description: string;
  status: string;
  location: string;
  current_jobsite: string;
  last_inspection_at: string;
};

type InventoryViewProps = {
  canCreateInventoryItem: boolean;
  isInventoryFormOpen: boolean;
  setIsInventoryFormOpen: (value: boolean | ((current: boolean) => boolean)) => void;
  inventoryForm: InventoryFormState;
  setInventoryForm: (value: InventoryFormState | ((current: InventoryFormState) => InventoryFormState)) => void;
  initialInventoryForm: InventoryFormState;
  handleInventorySubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  inventoryFeedback: string | null;
  isInventorySubmitting: boolean;
  inventorySearch: string;
  setInventorySearch: (value: string) => void;
  inventoryStatusFilter: string;
  setInventoryStatusFilter: (value: string) => void;
  inventorySourceFilter: 'all' | 'baseline' | 'manual';
  setInventorySourceFilter: (value: 'all' | 'baseline' | 'manual') => void;
  inventoryComponentSummary: InventoryComponentSummaryRecord[];
  filteredInventoryItems: InventoryItemRecord[];
  getInventoryDraft: (item: InventoryItemRecord) => InventoryItemUpdatePayload;
  updateInventoryDraft: (serial: string, patch: Partial<InventoryItemUpdatePayload>) => void;
  handleInventoryStatusUpdate: (serial: string) => Promise<void>;
  updatingInventorySerial: string | null;
  inventoryUpdateFeedback: string | null;
  clearInventoryFormFeedback: () => void;
};

export function InventoryView({
  canCreateInventoryItem,
  isInventoryFormOpen,
  setIsInventoryFormOpen,
  inventoryForm,
  setInventoryForm,
  initialInventoryForm,
  handleInventorySubmit,
  inventoryFeedback,
  isInventorySubmitting,
  inventorySearch,
  setInventorySearch,
  inventoryStatusFilter,
  setInventoryStatusFilter,
  inventorySourceFilter,
  setInventorySourceFilter,
  inventoryComponentSummary,
  filteredInventoryItems,
  getInventoryDraft,
  updateInventoryDraft,
  handleInventoryStatusUpdate,
  updatingInventorySerial,
  inventoryUpdateFeedback,
  clearInventoryFormFeedback,
}: InventoryViewProps) {
  const manualItems = filteredInventoryItems.filter((item) => item.source === 'manual');

  return (
    <>
      {canCreateInventoryItem ? (
        <section className="workspace-toolbar">
          <button className="primary-button" onClick={() => setIsInventoryFormOpen((current) => !current)}>
            {isInventoryFormOpen ? 'Ocultar registro' : 'Registrar pieza'}
          </button>
          <span className="user-pill">Alta, consulta y cambio de estado por serial</span>
        </section>
      ) : null}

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
                  setInventoryForm(initialInventoryForm);
                  clearInventoryFormFeedback();
                }}
              >
                Limpiar
              </button>
            </div>
          </form>

          {inventoryFeedback ? <p className="entry-feedback">{inventoryFeedback}</p> : null}
        </section>
      ) : null}

      <section className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Base por componente</p>
            <h3>Conteo exacto por referencia</h3>
          </div>
          <span className="user-pill">{inventoryComponentSummary.length} referencias</span>
        </div>

        <div className="component-summary-list">
          {inventoryComponentSummary.map((component) => (
            <article key={component.sku} className="component-summary-row">
              <div>
                <strong>{component.description}</strong>
                <p>{component.sku} · {component.category}</p>
              </div>
              <div className="data-row__meta data-row__meta--stacked">
                <span>Base esperada {component.baseline_target_items}</span>
                <span>Base registrada {component.baseline_items}</span>
                <span>Extra {component.manual_items}</span>
                <span>Total {component.total_items}</span>
                <span>Disponible {component.available_items}</span>
                <span>Reservado {component.reserved_items}</span>
                <span>Mantenimiento {component.maintenance_items}</span>
                <span>Obra {component.onsite_items}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Fuera de baseline</p>
            <h3>Piezas manuales o historicas</h3>
          </div>
          <span className="user-pill">{manualItems.length} piezas</span>
        </div>

        <div className="data-list">
          {manualItems.length ? manualItems.map((item) => (
            <article key={item.serial} className="data-row">
              <div>
                <strong>{item.serial}</strong>
                <p>{item.description}</p>
              </div>
              <div className="data-row__meta">
                <span>{item.sku}</span>
                <span>extra</span>
                <span className={`status-pill ${item.status}`}>{item.status}</span>
              </div>
            </article>
          )) : <p className="entry-feedback">No hay piezas fuera del baseline oficial.</p>}
        </div>
      </section>

      <section className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Detalle individual</p>
            <h3>Piezas registradas por serial</h3>
          </div>
          <span className="user-pill">{filteredInventoryItems.length} visibles</span>
        </div>

        <div className="data-filters">
          <input
            placeholder="Buscar por serial, SKU o descripcion"
            value={inventorySearch}
            onChange={(event) => setInventorySearch(event.target.value)}
          />
          <select value={inventoryStatusFilter} onChange={(event) => setInventoryStatusFilter(event.target.value)}>
            <option value="all">Todos los estados</option>
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="onsite">En obra</option>
            <option value="inspection">Inspeccion</option>
            <option value="maintenance">Mantenimiento</option>
            <option value="retired">Retirado</option>
          </select>
          <select value={inventorySourceFilter} onChange={(event) => setInventorySourceFilter(event.target.value as 'all' | 'baseline' | 'manual')}>
            <option value="all">Toda procedencia</option>
            <option value="baseline">Solo baseline</option>
            <option value="manual">Solo extras</option>
          </select>
        </div>

        <div className="data-list data-list--tall">
          {filteredInventoryItems.map((item) => (
            <article key={item.serial} className="data-row">
              <div>
                <strong>{item.serial}</strong>
                <p>{item.description}</p>
              </div>
              <div className="data-row__meta">
                <span>{item.sku}</span>
                <span>{item.category}</span>
                <span>{item.source === 'baseline' ? 'base' : 'extra'}</span>
                <span>{item.location}</span>
                <span className={`status-pill ${item.status}`}>{item.status}</span>
              </div>
              {canCreateInventoryItem ? (
                <div className="data-row__editor">
                  <select
                    value={getInventoryDraft(item).status}
                    onChange={(event) => updateInventoryDraft(item.serial, { status: event.target.value as InventoryItemRecord['status'] })}
                  >
                    <option value="available">Disponible</option>
                    <option value="reserved">Reservado</option>
                    <option value="onsite">En obra</option>
                    <option value="inspection">Inspeccion</option>
                    <option value="maintenance">Mantenimiento</option>
                    <option value="retired">Retirado</option>
                  </select>
                  <select
                    value={getInventoryDraft(item).location}
                    onChange={(event) => updateInventoryDraft(item.serial, { location: event.target.value as InventoryItemRecord['location'] })}
                  >
                    <option value="warehouse">Bodega</option>
                    <option value="jobsite">Obra</option>
                    <option value="transit">Transito</option>
                  </select>
                  <button
                    className="ghost-button"
                    onClick={() => void handleInventoryStatusUpdate(item.serial)}
                    disabled={updatingInventorySerial === item.serial}
                  >
                    {updatingInventorySerial === item.serial ? 'Guardando...' : 'Actualizar'}
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>

        {inventoryUpdateFeedback ? <p className="entry-feedback">{inventoryUpdateFeedback}</p> : null}
      </section>
    </>
  );
}
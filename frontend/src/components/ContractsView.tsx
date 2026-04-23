import type { ContractRecord, ContractUpdatePayload } from '../types';

type ContractFormState = {
  contract_number: string;
  customer_name: string;
  jobsite_name: string;
  billing_model: string;
  start_date: string;
  end_date: string;
  status: string;
  monthly_value: string;
  deposit_value: string;
};

type ContractsViewProps = {
  canCreateContract: boolean;
  isContractFormOpen: boolean;
  setIsContractFormOpen: (value: boolean | ((current: boolean) => boolean)) => void;
  contractForm: ContractFormState;
  setContractForm: (value: ContractFormState | ((current: ContractFormState) => ContractFormState)) => void;
  initialContractForm: ContractFormState;
  handleContractSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  contractFeedback: string | null;
  isContractSubmitting: boolean;
  contracts: ContractRecord[];
  clearContractFormFeedback: () => void;
  getContractDraft: (contract: ContractRecord) => ContractUpdatePayload;
  updateContractDraft: (contractNumber: string, patch: Partial<ContractUpdatePayload>) => void;
  handleContractStatusUpdate: (contractNumber: string) => Promise<void>;
  updatingContractNumber: string | null;
  contractUpdateFeedback: string | null;
};

export function ContractsView({
  canCreateContract,
  isContractFormOpen,
  setIsContractFormOpen,
  contractForm,
  setContractForm,
  initialContractForm,
  handleContractSubmit,
  contractFeedback,
  isContractSubmitting,
  contracts,
  clearContractFormFeedback,
  getContractDraft,
  updateContractDraft,
  handleContractStatusUpdate,
  updatingContractNumber,
  contractUpdateFeedback,
}: ContractsViewProps) {
  const activeContracts = contracts.filter((contract) => contract.status === 'active').length;

  return (
    <>
      {canCreateContract ? (
        <section className="workspace-toolbar">
          <button className="primary-button" onClick={() => setIsContractFormOpen((current) => !current)}>
            {isContractFormOpen ? 'Ocultar contrato' : 'Nuevo alquiler'}
          </button>
          <span className="user-pill">{activeContracts} activos con persistencia comercial real</span>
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
                  setContractForm(initialContractForm);
                  clearContractFormFeedback();
                }}
              >
                Limpiar
              </button>
            </div>
          </form>

          {contractFeedback ? <p className="entry-feedback">{contractFeedback}</p> : null}
        </section>
      ) : null}

      <section className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Comercial</p>
            <h3>Contratos activos y borradores</h3>
          </div>
          <span className="user-pill">{contracts.length} contratos</span>
        </div>

        <div className="data-list data-list--tall">
          {contracts.map((contract) => (
            <article key={contract.contract_number} className="data-row">
              <div>
                <strong>{contract.contract_number}</strong>
                <p>{contract.customer_name} · {contract.jobsite_name}</p>
              </div>
              <div className="data-row__meta data-row__meta--stacked">
                <span>{contract.billing_model}</span>
                <span>{contract.start_date} a {contract.end_date}</span>
                <span>${contract.monthly_value.toLocaleString('es-CO')}</span>
                <span className={`status-pill ${contract.status}`}>{contract.status}</span>
              </div>
              {canCreateContract ? (
                <div className="data-row__editor">
                  <select
                    value={getContractDraft(contract).status}
                    onChange={(event) => updateContractDraft(contract.contract_number, { status: event.target.value as ContractRecord['status'] })}
                  >
                    <option value="draft">Borrador</option>
                    <option value="active">Activo</option>
                    <option value="closed">Cerrado</option>
                  </select>
                  <button
                    className="ghost-button"
                    onClick={() => void handleContractStatusUpdate(contract.contract_number)}
                    disabled={updatingContractNumber === contract.contract_number}
                  >
                    {updatingContractNumber === contract.contract_number ? 'Guardando...' : 'Actualizar'}
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>

        {contractFeedback ? <p className="entry-feedback">{contractFeedback}</p> : null}
        {contractUpdateFeedback ? <p className="entry-feedback">{contractUpdateFeedback}</p> : null}
      </section>
    </>
  );
}
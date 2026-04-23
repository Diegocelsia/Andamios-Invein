import { useState } from 'react';

import type { ContractCreatePayload, KitRecord } from '../types';

type KitsViewProps = {
  kits: KitRecord[];
  canReserveKits: boolean;
  canCreateContract: boolean;
  reserveKit: (code: string, contractPayload?: ContractCreatePayload) => Promise<void>;
  reservingKitCode: string | null;
  kitFeedback: string | null;
};

const INITIAL_KIT_CONTRACT = {
  contract_number: '',
  customer_name: '',
  jobsite_name: '',
  billing_model: 'monthly',
  start_date: '2026-05-01',
  end_date: '2026-06-01',
  status: 'active' as const,
  monthly_value: '11000000',
  deposit_value: '3500000',
};

export function KitsView({ kits, canReserveKits, canCreateContract, reserveKit, reservingKitCode, kitFeedback }: KitsViewProps) {
  const availableKits = kits.filter((kit) => kit.available_to_commit).length;
  const [createContractOnReserve, setCreateContractOnReserve] = useState(false);
  const [contractDraft, setContractDraft] = useState(INITIAL_KIT_CONTRACT);

  function buildContractPayload(): ContractCreatePayload | undefined {
    if (!createContractOnReserve || !canCreateContract) {
      return undefined;
    }

    return {
      contract_number: contractDraft.contract_number,
      customer_name: contractDraft.customer_name,
      jobsite_name: contractDraft.jobsite_name,
      billing_model: contractDraft.billing_model,
      start_date: contractDraft.start_date,
      end_date: contractDraft.end_date,
      status: contractDraft.status,
      monthly_value: Number(contractDraft.monthly_value),
      deposit_value: Number(contractDraft.deposit_value),
    };
  }

  return (
    <>
      <section className="workspace-toolbar">
        <span className="user-pill">{availableKits} kits listos para comprometer</span>
        <span className="user-pill">Reserva inmediata sobre inventario persistente</span>
      </section>

      {canCreateContract ? (
        <section className="entry-panel contract-panel">
          <div className="entry-panel__header">
            <div>
              <p className="eyebrow">Salida comercial</p>
              <h3>Contrato opcional al reservar kit</h3>
            </div>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={createContractOnReserve}
                onChange={(event) => setCreateContractOnReserve(event.target.checked)}
              />
              Crear contrato en la misma operacion
            </label>
          </div>

          {createContractOnReserve ? (
            <div className="entry-form">
              <label>
                Numero
                <input
                  value={contractDraft.contract_number}
                  onChange={(event) => setContractDraft((current) => ({ ...current, contract_number: event.target.value }))}
                />
              </label>
              <label>
                Cliente
                <input
                  value={contractDraft.customer_name}
                  onChange={(event) => setContractDraft((current) => ({ ...current, customer_name: event.target.value }))}
                />
              </label>
              <label>
                Obra
                <input
                  value={contractDraft.jobsite_name}
                  onChange={(event) => setContractDraft((current) => ({ ...current, jobsite_name: event.target.value }))}
                />
              </label>
              <label>
                Modelo de cobro
                <select
                  value={contractDraft.billing_model}
                  onChange={(event) => setContractDraft((current) => ({ ...current, billing_model: event.target.value }))}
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
                  value={contractDraft.start_date}
                  onChange={(event) => setContractDraft((current) => ({ ...current, start_date: event.target.value }))}
                />
              </label>
              <label>
                Fin
                <input
                  type="date"
                  value={contractDraft.end_date}
                  onChange={(event) => setContractDraft((current) => ({ ...current, end_date: event.target.value }))}
                />
              </label>
              <label>
                Canon mensual
                <input
                  value={contractDraft.monthly_value}
                  onChange={(event) => setContractDraft((current) => ({ ...current, monthly_value: event.target.value }))}
                />
              </label>
              <label>
                Deposito
                <input
                  value={contractDraft.deposit_value}
                  onChange={(event) => setContractDraft((current) => ({ ...current, deposit_value: event.target.value }))}
                />
              </label>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="workspace-summary-grid">
        {kits.map((kit) => (
          <article key={kit.code} className="data-panel workspace-panel">
            <div className="data-panel__header">
              <div>
                <p className="eyebrow">Kit operativo</p>
                <h3>{kit.name}</h3>
              </div>
              <span className={`status-pill ${kit.available_to_commit ? 'active' : 'closed'}`}>
                {kit.available_to_commit ? 'disponible' : 'sin stock'}
              </span>
            </div>

            <div className="kit-meta">
              <span>{kit.code}</span>
              <span>{kit.span_meters}</span>
              <span>{kit.level_count} niveles</span>
            </div>

            <div className="tag-list">
              {kit.components.map((component) => (
                <span key={`${kit.code}-${component.sku}`} className="kit-component-pill">
                  {component.sku} x{component.quantity}
                </span>
              ))}
            </div>

            <button
              className="primary-button"
              onClick={() => void reserveKit(kit.code, buildContractPayload())}
              disabled={!canReserveKits || !kit.available_to_commit || reservingKitCode === kit.code}
            >
              {reservingKitCode === kit.code ? 'Reservando...' : 'Reservar kit'}
            </button>
          </article>
        ))}
      </section>

      {kitFeedback ? <p className="entry-feedback">{kitFeedback}</p> : null}
    </>
  );
}
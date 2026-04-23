import type { AuditEventRecord, RoleRecord } from '../types';

type SecurityViewProps = {
  auditEvents: AuditEventRecord[];
  roles: RoleRecord[];
};

export function SecurityView({ auditEvents, roles }: SecurityViewProps) {
  return (
    <section className="workspace-summary-grid security-grid">
      <article className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Trazabilidad</p>
            <h3>Eventos recientes</h3>
          </div>
          <span className="user-pill">{auditEvents.length} visibles</span>
        </div>

        <div className="data-list data-list--tall">
          {auditEvents.map((event) => (
            <article key={`${event.happened_at}-${event.entity_reference}-${event.action}`} className="data-row">
              <div>
                <strong>{event.action}</strong>
                <p>{event.actor} · {event.module}</p>
              </div>
              <div className="data-row__meta data-row__meta--stacked">
                <span>{new Date(event.happened_at).toLocaleString('es-CO')}</span>
                <span>{event.entity_reference}</span>
              </div>
            </article>
          ))}
        </div>
      </article>

      <article className="data-panel workspace-panel">
        <div className="data-panel__header">
          <div>
            <p className="eyebrow">Gobierno</p>
            <h3>Roles y permisos</h3>
          </div>
          <span className="user-pill">{roles.length} roles</span>
        </div>

        <div className="data-list data-list--tall">
          {roles.map((role) => (
            <article key={role.code} className="data-row">
              <div>
                <strong>{role.name}</strong>
                <p>{role.code}</p>
              </div>
              <div className="tag-list tag-list--dense">
                {Object.entries(role.module_permissions).map(([module, actions]) => (
                  <span key={`${role.code}-${module}`} className="kit-component-pill">
                    {module}: {actions.join(', ')}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </article>
    </section>
  );
}
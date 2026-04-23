import type { AppView } from '../types';

const navItems: Array<{ label: string; view: AppView }> = [
  { label: 'Dashboard', view: 'dashboard' },
  { label: 'Inventario', view: 'inventory' },
  { label: 'Kits', view: 'kits' },
  { label: 'Contratos', view: 'contracts' },
  { label: 'Mantenimiento', view: 'maintenance' },
  { label: 'Finanzas', view: 'finance' },
  { label: 'CRM', view: 'crm' },
  { label: 'Seguridad', view: 'security' },
];

type SidebarProps = {
  activeView: AppView;
  onSelect: (view: AppView) => void;
};

export function Sidebar({ activeView, onSelect }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand-block">
        <div className="brand-mark">CI</div>
        <div>
          <p className="eyebrow">Andamios Invein</p>
          <h1>ERP Ringlock</h1>
        </div>
      </div>

      <nav className="nav-list" aria-label="Principal">
        {navItems.map((item) => (
          <button
            key={item.view}
            className={item.view === activeView ? 'nav-item active' : 'nav-item'}
            onClick={() => onSelect(item.view)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <section className="sidebar-card">
        <p className="eyebrow">Operacion local</p>
        <strong>Nodo principal</strong>
        <span>PostgreSQL + API REST + panel web multiusuario</span>
      </section>
    </aside>
  );
}
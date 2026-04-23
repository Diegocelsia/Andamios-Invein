import type { ModuleCard } from '../types';

type ModulePanelProps = {
  module: ModuleCard;
};

export function ModulePanel({ module }: ModulePanelProps) {
  return (
    <article className="module-panel">
      <div className="module-panel__header">
        <div>
          <p className="eyebrow">Modulo operativo</p>
          <h3>{module.title}</h3>
        </div>
        <button className="ghost-button">{module.secondaryAction}</button>
      </div>
      <p className="module-panel__description">{module.description}</p>
      <ul className="tag-list">
        {module.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button className="primary-button">{module.primaryAction}</button>
    </article>
  );
}
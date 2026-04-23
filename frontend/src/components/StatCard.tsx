import type { Metric } from '../types';

type StatCardProps = {
  metric: Metric;
};

export function StatCard({ metric }: StatCardProps) {
  return (
    <article className={`stat-card ${metric.tone}`}>
      <p>{metric.label}</p>
      <strong>{metric.value}</strong>
      <span>{metric.change}</span>
    </article>
  );
}
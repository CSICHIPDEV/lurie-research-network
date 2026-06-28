interface ProfileMetricsProps {
  publications: number;
  citations: number | string;
  projects: number;
  patents: number;
}

export function ProfileMetrics({ publications, citations, projects, patents }: ProfileMetricsProps) {
  const metrics = [
    { value: publications, label: 'Publications' },
    { value: citations, label: 'Citations' },
    { value: projects, label: 'Current Projects' },
    { value: patents, label: 'Patents' },
  ];

  return (
    <div className="card">
      <div className="grid grid-cols-4 divide-x divide-slate-200">
        {metrics.map((m, i) => (
          <div key={i} className="text-center px-4 first:pl-0 last:pr-0">
            <div className="text-2xl font-bold text-slate-900">{m.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

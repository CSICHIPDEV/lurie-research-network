interface StatusPillProps {
  status: string;
}

const statusStyles: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  Active: 'bg-emerald-50 text-emerald-700',
  planning: 'bg-slate-100 text-slate-600',
  Planning: 'bg-slate-100 text-slate-600',
  completed: 'bg-blue-50 text-blue-700',
  Completed: 'bg-blue-50 text-blue-700',
  'on-hold': 'bg-amber-50 text-amber-700',
};

export function StatusPill({ status }: StatusPillProps) {
  const style = statusStyles[status] || 'bg-slate-100 text-slate-600';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {status}
    </span>
  );
}

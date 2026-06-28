import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';

interface Project {
  id: string;
  name: string;
  description?: string;
  status: string;
}

interface CurrentProjectsCardProps {
  projects: Project[];
}

export function CurrentProjectsCard({ projects }: CurrentProjectsCardProps) {
  if (!projects || projects.length === 0) return null;
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[17px] font-bold text-slate-900">Current Projects</h3>
        <button className="text-primary-600 hover:text-primary-800 text-sm font-medium">View all</button>
      </div>
      <div className="space-y-3">
        {projects.slice(0, 3).map((p) => (
          <div key={p.id} className="flex items-start gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
            <div className="w-10 h-10 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-slate-900 text-sm">{p.name}</h4>
                <StatusPill status={p.status} />
              </div>
              {p.description && (
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{p.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

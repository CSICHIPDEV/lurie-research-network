import { Card } from '@/components/ui/Card';

interface Publication {
  id: string;
  title: string;
  authors?: string;
  journal?: string;
  publicationDate?: string;
  citationCount: number;
}

interface RecentPublicationsCardProps {
  publications: Publication[];
}

export function RecentPublicationsCard({ publications }: RecentPublicationsCardProps) {
  if (!publications || publications.length === 0) return null;
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[17px] font-bold text-slate-900">Recent Publications</h3>
        <button className="text-primary-600 hover:text-primary-800 text-sm font-medium">View all</button>
      </div>
      <div className="space-y-3">
        {publications.slice(0, 5).map((pub) => (
          <div key={pub.id} className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
            <div className="min-w-0">
              <h4 className="font-semibold text-primary-700 text-sm leading-snug">{pub.title}</h4>
              <p className="text-xs text-slate-500 mt-1">
                {pub.journal && <span>{pub.journal}{pub.publicationDate ? `, ${new Date(pub.publicationDate).getFullYear()}` : ''}</span>}
              </p>
              {pub.authors && <p className="text-xs text-slate-400 mt-0.5">{pub.authors}</p>}
            </div>
            {pub.citationCount > 0 && (
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap flex-shrink-0">
                {pub.citationCount.toLocaleString()} Citations
              </span>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

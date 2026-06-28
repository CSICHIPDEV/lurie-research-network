import { Card } from '@/components/ui/Card';

interface Collaborator {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl?: string;
}

interface CollaboratorsCardProps {
  collaborators: Collaborator[];
}

export function CollaboratorsCard({ collaborators }: CollaboratorsCardProps) {
  if (!collaborators || collaborators.length === 0) return null;
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[17px] font-bold text-slate-900">Collaborators</h3>
        <button className="text-primary-600 hover:text-primary-800 text-sm font-medium">View all</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {collaborators.slice(0, 8).map((c) => (
          <div
            key={c.id}
            className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-500 overflow-hidden"
            title={`${c.firstName} ${c.lastName}`}
          >
            {c.photoUrl ? (
              <img src={c.photoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              `${c.firstName[0]}${c.lastName[0]}`
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

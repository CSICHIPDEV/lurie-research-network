import { Card } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';

interface ExpertiseTagsCardProps {
  tags: { id: string; name: string }[];
}

export function ExpertiseTagsCard({ tags }: ExpertiseTagsCardProps) {
  if (!tags || tags.length === 0) return null;
  return (
    <Card>
      <h3 className="text-[17px] font-bold text-slate-900 mb-3">Areas of Expertise</h3>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <Tag key={t.id} label={t.name} />
        ))}
      </div>
    </Card>
  );
}

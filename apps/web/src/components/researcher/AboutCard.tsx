import { Card } from '@/components/ui/Card';

interface AboutCardProps {
  bio?: string;
}

export function AboutCard({ bio }: AboutCardProps) {
  if (!bio) return null;
  return (
    <Card>
      <h3 className="text-[17px] font-bold text-slate-900 mb-3">About</h3>
      <p className="text-[14px] text-slate-600 leading-relaxed whitespace-pre-line line-clamp-6">
        {bio}
      </p>
      {bio.length > 400 && (
        <button className="text-primary-600 hover:text-primary-800 text-sm font-medium mt-2">
          Read more →
        </button>
      )}
    </Card>
  );
}

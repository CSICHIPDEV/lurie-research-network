import { Card } from '@/components/ui/Card';

interface ResearchInterestsCardProps {
  interests: string[];
}

export function ResearchInterestsCard({ interests }: ResearchInterestsCardProps) {
  if (!interests || interests.length === 0) return null;
  return (
    <Card>
      <h3 className="text-[17px] font-bold text-slate-900 mb-3">Research Interests</h3>
      <ul className="space-y-2">
        {interests.map((interest, i) => (
          <li key={i} className="flex items-start gap-2 text-[14px] text-slate-700">
            <svg className="w-4 h-4 text-primary-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            {interest}
          </li>
        ))}
      </ul>
      {interests.length > 5 && (
        <button className="text-primary-600 hover:text-primary-800 text-sm font-medium mt-2">
          View all
        </button>
      )}
    </Card>
  );
}

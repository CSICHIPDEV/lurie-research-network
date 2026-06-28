import { Tag } from '@/components/ui/Tag';

interface ProfileHeaderProps {
  firstName: string;
  lastName: string;
  credentials?: string;
  title?: string;
  department?: { id: string; name: string };
  institution?: string;
  verified: boolean;
  tags: { id: string; name: string }[];
}

export function ProfileHeader({
  firstName, lastName, credentials, title, department, institution, verified, tags,
}: ProfileHeaderProps) {
  return (
    <div>
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-[32px] font-bold text-slate-900 leading-tight">
          {firstName} {lastName}
          {credentials && <span className="text-slate-500 font-normal">, {credentials}</span>}
        </h1>
        {verified && (
          <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Verified
          </span>
        )}
      </div>

      {title && <p className="text-slate-600 mt-1 text-[15px]">{title}</p>}
      {(department || institution) && (
        <p className="text-slate-500 text-sm mt-0.5">
          {[department?.name, institution].filter(Boolean).join(', ')}
        </p>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {tags.map((t) => (
            <Tag key={t.id} label={t.name} />
          ))}
        </div>
      )}
    </div>
  );
}

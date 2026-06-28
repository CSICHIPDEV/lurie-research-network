import { Button } from '@/components/ui/Button';

interface ProfileSidebarProps {
  photoUrl?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  officeLocation?: string;
  institution?: string;
  department?: { id: string; name: string };
  title?: string;
  orcid?: string;
  googleScholar?: string;
  linkedin?: string;
  personalWebsite?: string;
  onContact: () => void;
  onCollaborate: () => void;
}

export function ProfileSidebar({
  photoUrl, firstName, lastName, email, phone, officeLocation,
  institution, department, title, orcid, googleScholar, linkedin,
  personalWebsite, onContact, onCollaborate,
}: ProfileSidebarProps) {
  return (
    <div className="card p-0 overflow-hidden">
      {/* Photo */}
      <div className="w-full h-[240px] bg-slate-100 flex items-center justify-center overflow-hidden">
        {photoUrl ? (
          <img src={photoUrl} alt={`${firstName} ${lastName}`} className="w-full h-full object-cover" />
        ) : (
          <span className="text-6xl font-bold text-slate-300">
            {firstName[0]}{lastName[0]}
          </span>
        )}
      </div>

      {/* Action Buttons */}
      <div className="p-4 space-y-2">
        <Button onClick={onContact} className="w-full">Contact Researcher</Button>
        <Button variant="outline" onClick={onCollaborate} className="w-full">Request Collaboration</Button>
        <Button variant="outline" className="w-full">Add to Network</Button>
      </div>

      {/* Profile Overview */}
      <div className="px-4 pb-4 space-y-3.5">
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Profile Overview</h4>

        {department && (
          <MetaItem label="Department" value={department.name} />
        )}
        {title && <MetaItem label="Title" value={title} />}
        {institution && <MetaItem label="Institution" value={institution} />}
        {officeLocation && <MetaItem label="Location" value={officeLocation} />}
        {email && (
          <MetaItem label="Email">
            <a href={`mailto:${email}`} className="text-primary-600 hover:underline text-[13px]">{email}</a>
          </MetaItem>
        )}
        {phone && <MetaItem label="Phone" value={phone} />}
        {personalWebsite && (
          <MetaItem label="Website">
            <a href={personalWebsite} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline text-[13px]">Visit</a>
          </MetaItem>
        )}
        {orcid && (
          <MetaItem label="ORCID">
            <a href={orcid.startsWith('http') ? orcid : `https://orcid.org/${orcid}`} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline text-[13px]">View</a>
          </MetaItem>
        )}
        {googleScholar && (
          <MetaItem label="Google Scholar">
            <a href={googleScholar} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline text-[13px]">View</a>
          </MetaItem>
        )}
        {linkedin && (
          <MetaItem label="LinkedIn">
            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline text-[13px]">View</a>
          </MetaItem>
        )}
      </div>
    </div>
  );
}

function MetaItem({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div>
      <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{label}</span>
      {value ? <span className="text-[13px] text-slate-700">{value}</span> : children}
    </div>
  );
}

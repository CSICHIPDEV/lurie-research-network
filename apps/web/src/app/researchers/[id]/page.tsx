'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getResearcher } from '@/lib/api';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ProfileSidebar } from '@/components/researcher/ProfileSidebar';
import { ProfileHeader } from '@/components/researcher/ProfileHeader';
import { ProfileMetrics } from '@/components/researcher/ProfileMetrics';
import { ProfileTabs } from '@/components/researcher/ProfileTabs';
import { AboutCard } from '@/components/researcher/AboutCard';
import { ResearchInterestsCard } from '@/components/researcher/ResearchInterestsCard';
import { CurrentProjectsCard } from '@/components/researcher/CurrentProjectsCard';
import { RecentPublicationsCard } from '@/components/researcher/RecentPublicationsCard';
import { ExpertiseTagsCard } from '@/components/researcher/ExpertiseTagsCard';
import { CollaboratorsCard } from '@/components/researcher/CollaboratorsCard';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';

interface Tag {
  id: string;
  name: string;
}

interface Publication {
  id: string;
  title: string;
  authors?: string;
  journal?: string;
  publicationDate?: string;
  doi?: string;
  citationCount: number;
  expertiseTags: { tag: Tag }[];
}

interface Project {
  id: string;
  name: string;
  description?: string;
  status: string;
  role?: string;
  project: {
    id: string;
    name: string;
    description?: string;
    status: string;
  };
}

interface Procedure {
  id: string;
  name: string;
  description?: string;
  turnaroundTime?: string;
}

interface Researcher {
  id: string;
  firstName: string;
  lastName: string;
  credentials?: string;
  title?: string;
  institution?: string;
  shortBio?: string;
  longBio?: string;
  researchMission?: string;
  education?: string;
  careerSummary?: string;
  email?: string;
  phone?: string;
  officeLocation?: string;
  orcid?: string;
  pubmed?: string;
  googleScholar?: string;
  linkedin?: string;
  personalWebsite?: string;
  photoUrl?: string;
  verified: boolean;
  department?: { id: string; name: string; description?: string };
  expertiseTags: { tag: Tag }[];
  publicationLinks: { publication: Publication }[];
  projects: Project[];
  procedureServices: Procedure[];
  mediaAssets: { id: string; fileName: string; filePath: string; mimeType: string; assetType: string; caption?: string }[];
}

export default function ResearcherProfilePage() {
  const params = useParams();
  const id = params.id as string;
  const [researcher, setResearcher] = useState<Researcher | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showCollabForm, setShowCollabForm] = useState(false);
  const [collabSubmitting, setCollabSubmitting] = useState(false);
  const [collabSubmitted, setCollabSubmitted] = useState(false);

  useEffect(() => {
    if (!id) return;
    getResearcher(id)
      .then(setResearcher)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-[1536px] mx-auto px-4 py-12 text-center text-slate-500">
        Loading profile...
      </div>
    );
  }

  if (!researcher) {
    return (
      <div className="max-w-[1536px] mx-auto px-4 py-12 text-center">
        <h2 className="text-xl font-semibold text-slate-900">Researcher not found</h2>
        <Link href="/directory" className="text-primary-600 hover:underline mt-2 inline-block">
          Back to directory
        </Link>
      </div>
    );
  }

  const tags = researcher.expertiseTags?.map((et) => et.tag) || [];
  const publications = researcher.publicationLinks?.map((pl) => pl.publication) || [];
  const activeProjects = researcher.projects?.filter((p) => p.project.status === 'active') || [];
  const totalCitations = publications.reduce((sum, p) => sum + (p.citationCount || 0), 0);

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'publications', label: `Publications (${publications.length})` },
    { key: 'projects', label: `Projects (${researcher.projects?.length || 0})` },
    { key: 'expertise', label: 'Expertise' },
    { key: 'media', label: `Media (${researcher.mediaAssets?.length || 0})` },
    { key: 'collaborators', label: 'Collaborators' },
    { key: 'services', label: 'Procedures & Services' },
  ];

  const handleContact = () => {
    if (researcher.email) window.location.href = `mailto:${researcher.email}`;
  };

  const handleCollaborate = () => setShowCollabForm(true);

  const submitCollaboration = async (e: React.FormEvent) => {
    e.preventDefault();
    setCollabSubmitting(true);
    const form = e.target as HTMLFormElement;
    const data = {
      researcherId: researcher.id,
      requesterName: (form.elements.namedItem('name') as HTMLInputElement).value,
      requesterEmail: (form.elements.namedItem('email') as HTMLInputElement).value,
      organization: (form.elements.namedItem('institution') as HTMLInputElement).value,
      requestType: 'research_collaboration',
      projectSummary: (form.elements.namedItem('message') as HTMLTextAreaElement).value,
    };
    try {
      const token = localStorage.getItem('rh_token');
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/collaborations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(data),
      });
      setCollabSubmitted(true);
    } catch {} finally { setCollabSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Breadcrumbs items={[
        { label: 'Home', href: '/' },
        { label: 'Researchers', href: '/directory' },
        { label: `${researcher.firstName} ${researcher.lastName}` },
      ]} />

      {/* Main Layout */}
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="flex gap-6">
          {/* Left Sidebar */}
          <div className="w-[320px] flex-shrink-0 hidden lg:block">
            <div className="sticky top-[88px] space-y-4">
              <ProfileSidebar
                photoUrl={researcher.photoUrl}
                firstName={researcher.firstName}
                lastName={researcher.lastName}
                email={researcher.email}
                phone={researcher.phone}
                officeLocation={researcher.officeLocation}
                institution={researcher.institution}
                department={researcher.department}
                title={researcher.title}
                orcid={researcher.orcid}
                googleScholar={researcher.googleScholar}
                linkedin={researcher.linkedin}
                personalWebsite={researcher.personalWebsite}
                onContact={handleContact}
                onCollaborate={handleCollaborate}
              />
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Mobile: photo + name stacked */}
            <div className="lg:hidden mb-4">
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {researcher.photoUrl ? (
                    <img src={researcher.photoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-slate-300">{researcher.firstName[0]}{researcher.lastName[0]}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <ProfileHeader
                    firstName={researcher.firstName}
                    lastName={researcher.lastName}
                    credentials={researcher.credentials}
                    title={researcher.title}
                    department={researcher.department}
                    institution={researcher.institution}
                    verified={researcher.verified}
                    tags={tags}
                  />
                </div>
              </div>
              {/* Mobile action buttons */}
              <div className="flex gap-2 mt-3">
                {researcher.email && (
                  <a href={`mailto:${researcher.email}`} className="btn-primary flex-1 text-center text-sm">Contact</a>
                )}
                <button onClick={() => setShowCollabForm(true)} className="btn-secondary flex-1 text-sm">Collaborate</button>
              </div>
            </div>

            {/* Desktop: header + metrics row */}
            <div className="hidden lg:block">
              <div className="flex items-start gap-6 mb-6">
                <div className="flex-1">
                  <ProfileHeader
                    firstName={researcher.firstName}
                    lastName={researcher.lastName}
                    credentials={researcher.credentials}
                    title={researcher.title}
                    department={researcher.department}
                    institution={researcher.institution}
                    verified={researcher.verified}
                    tags={tags}
                  />
                </div>
              </div>
              <ProfileMetrics
                publications={publications.length}
                citations={totalCitations >= 1000 ? `${(totalCitations / 1000).toFixed(0)}K` : totalCitations}
                projects={activeProjects.length}
                patents={0}
              />
            </div>

            {/* Mobile metrics */}
            <div className="lg:hidden mb-4">
              <ProfileMetrics
                publications={publications.length}
                citations={totalCitations >= 1000 ? `${(totalCitations / 1000).toFixed(0)}K` : totalCitations}
                projects={activeProjects.length}
                patents={0}
              />
            </div>

            {/* Tabs */}
            <div className="mt-6 mb-6">
              <ProfileTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            {/* Tab Content */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <AboutCard bio={researcher.longBio || researcher.shortBio} />
                  <ResearchInterestsCard interests={tags.map((t) => t.name)} />
                </div>
                <CurrentProjectsCard projects={activeProjects.map((p) => ({ id: p.project.id, name: p.project.name, description: p.project.description, status: p.project.status }))} />
                <RecentPublicationsCard publications={publications} />
              </div>
            )}

            {activeTab === 'publications' && (
              <div className="space-y-4">
                {publications.length === 0 ? (
                  <p className="text-slate-500">No publications available.</p>
                ) : (
                  publications.map((pub) => (
                    <Card key={pub.id}>
                      <h4 className="font-semibold text-slate-900">{pub.title}</h4>
                      <p className="text-sm text-slate-600 mt-1">{pub.authors}</p>
                      <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-500">
                        {pub.journal && <span>{pub.journal}</span>}
                        {pub.publicationDate && (
                          <span>{new Date(pub.publicationDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</span>
                        )}
                        {pub.citationCount > 0 && <span>{pub.citationCount} citations</span>}
                      </div>
                      {pub.expertiseTags?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {pub.expertiseTags.map((et) => (
                            <span key={et.tag.id} className="tag-pill text-xs">{et.tag.name}</span>
                          ))}
                        </div>
                      )}
                      {pub.doi && (
                        <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 hover:underline mt-2 inline-block">
                          DOI: {pub.doi}
                        </a>
                      )}
                    </Card>
                  ))
                )}
              </div>
            )}

            {activeTab === 'projects' && (
              <div className="space-y-4">
                {researcher.projects?.length === 0 ? (
                  <p className="text-slate-500">No projects available.</p>
                ) : (
                  researcher.projects.map((p) => (
                    <Card key={p.project.id}>
                      <div className="flex items-center gap-2 mb-2">
                        <StatusPill status={p.project.status} />
                        {p.role && <span className="text-xs text-slate-400">· {p.role}</span>}
                      </div>
                      <h4 className="font-semibold text-slate-900">{p.project.name}</h4>
                      {p.project.description && (
                        <p className="text-sm text-slate-600 mt-1">{p.project.description}</p>
                      )}
                    </Card>
                  ))
                )}
              </div>
            )}

            {activeTab === 'expertise' && (
              <Card>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Areas of Expertise</h3>
                {tags.length === 0 ? (
                  <p className="text-slate-500">No expertise tags assigned.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {tags.map((t) => (
                      <div key={t.id} className="bg-primary-50 rounded-lg p-3 text-center">
                        <span className="text-sm font-medium text-primary-700">{t.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {activeTab === 'media' && (
              <div>
                {researcher.mediaAssets?.length === 0 ? (
                  <p className="text-slate-500">No media available.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {researcher.mediaAssets.map((m) => (
                      <Card key={m.id}>
                        {m.mimeType?.startsWith('image/') ? (
                          <img
                            src={m.filePath?.startsWith('http') ? m.filePath : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}${m.filePath}`}
                            alt={m.caption || m.fileName}
                            className="w-full h-36 object-cover rounded-lg mb-2"
                          />
                        ) : (
                          <div className="w-full h-36 bg-slate-100 rounded-lg flex items-center justify-center mb-2">
                            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                        <p className="text-xs text-slate-600 truncate">{m.caption || m.fileName}</p>
                        <span className="text-xs text-slate-400">{m.assetType}</span>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'collaborators' && (
              <Card>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Collaborators</h3>
                <p className="text-slate-500 text-sm">Collaborator information will appear here when researchers connect through the platform.</p>
              </Card>
            )}

            {activeTab === 'services' && (
              <div className="space-y-4">
                {researcher.procedureServices?.length === 0 ? (
                  <p className="text-slate-500">No services listed.</p>
                ) : (
                  researcher.procedureServices.map((svc) => (
                    <Card key={svc.id}>
                      <h4 className="font-semibold text-slate-900">{svc.name}</h4>
                      {svc.description && <p className="text-sm text-slate-600 mt-1">{svc.description}</p>}
                      {svc.turnaroundTime && (
                        <p className="text-xs text-slate-500 mt-2">Turnaround: {svc.turnaroundTime}</p>
                      )}
                    </Card>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right Column — Overview only */}
          {activeTab === 'overview' && (
            <div className="w-[340px] flex-shrink-0 hidden xl:block">
              <div className="sticky top-[88px] space-y-4">
                <ExpertiseTagsCard tags={tags} />
                <CollaboratorsCard collaborators={[]} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collaboration Request Modal */}
      {showCollabForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Request Collaboration</h3>
              <button onClick={() => { setShowCollabForm(false); setCollabSubmitted(false); }} className="text-slate-400 hover:text-slate-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {collabSubmitted ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-slate-900 font-medium">Request submitted!</p>
                <p className="text-sm text-slate-500 mt-1">We&apos;ll notify {researcher.firstName} {researcher.lastName} of your interest.</p>
                <button onClick={() => { setShowCollabForm(false); setCollabSubmitted(false); }} className="btn-primary mt-4">Close</button>
              </div>
            ) : (
              <form onSubmit={submitCollaboration} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Your Name</label>
                  <input name="name" required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Your Email</label>
                  <input name="email" type="email" required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Institution</label>
                  <input name="institution" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                  <textarea name="message" rows={3} required className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Describe your collaboration interest..." />
                </div>
                <button type="submit" disabled={collabSubmitting} className="btn-primary w-full">
                  {collabSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

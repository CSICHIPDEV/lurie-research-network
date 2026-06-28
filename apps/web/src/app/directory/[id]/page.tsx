'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getResearcher } from '@/lib/api';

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
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-gray-500">
        Loading profile...
      </div>
    );
  }

  if (!researcher) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <h2 className="text-xl font-semibold text-gray-900">Researcher not found</h2>
        <Link href="/directory" className="text-primary-600 hover:underline mt-2 inline-block">
          Back to directory
        </Link>
      </div>
    );
  }

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'publications', label: `Publications (${researcher.publicationLinks?.length || 0})` },
    { key: 'projects', label: `Projects (${researcher.projects?.length || 0})` },
    { key: 'expertise', label: 'Expertise' },
    { key: 'services', label: 'Services' },
    { key: 'media', label: `Media (${researcher.mediaAssets?.length || 0})` },
  ];

  return (
    <div>
      {/* Profile Header */}
      <div className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {/* Photo */}
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-primary-600 flex items-center justify-center text-white font-bold text-4xl flex-shrink-0 border-4 border-primary-400">
              {researcher.photoUrl ? (
                <img src={researcher.photoUrl} alt="" className="w-full h-full rounded-xl object-cover" />
              ) : (
                `${researcher.firstName[0]}${researcher.lastName[0]}`
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold">
                  {researcher.firstName} {researcher.lastName}
                  {researcher.credentials && (
                    <span className="text-primary-200 font-normal">, {researcher.credentials}</span>
                  )}
                </h1>
                {researcher.verified && (
                  <span className="inline-flex items-center text-xs bg-green-500/20 text-green-200 px-2 py-0.5 rounded-full">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Verified
                  </span>
                )}
              </div>
              {researcher.title && <p className="text-primary-200 mt-1">{researcher.title}</p>}
              {researcher.department && (
                <Link href={`/departments/${researcher.department.id}`} className="text-primary-300 hover:text-white transition-colors text-sm">
                  {researcher.department.name}
                </Link>
              )}
              {researcher.institution && (
                <p className="text-primary-400 text-sm mt-0.5">{researcher.institution}</p>
              )}
            </div>

            {/* Contact Button */}
            <div className="flex gap-2">
              {researcher.email && (
                <a href={`mailto:${researcher.email}`} className="btn-primary bg-white !text-primary-800 hover:!bg-primary-50 text-sm">
                  Contact
                </a>
              )}
              <button onClick={() => setShowCollabForm(true)} className="border border-primary-300 text-white px-3 py-1.5 rounded-lg hover:bg-primary-600 transition-colors text-sm">
                Request Collaboration
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="card space-y-4">
              <h3 className="font-semibold text-gray-900">Contact & Links</h3>
              {researcher.email && (
                <div className="text-sm">
                  <span className="text-gray-500">Email</span>
                  <a href={`mailto:${researcher.email}`} className="block text-primary-600 hover:underline">{researcher.email}</a>
                </div>
              )}
              {researcher.officeLocation && (
                <div className="text-sm">
                  <span className="text-gray-500">Office</span>
                  <p className="text-gray-900">{researcher.officeLocation}</p>
                </div>
              )}
              <div className="space-y-1 pt-2 border-t border-gray-100">
                {researcher.orcid && (
                  <a href={researcher.orcid} target="_blank" rel="noopener noreferrer" className="block text-sm text-primary-600 hover:underline">ORCID</a>
                )}
                {researcher.pubmed && (
                  <a href={researcher.pubmed} target="_blank" rel="noopener noreferrer" className="block text-sm text-primary-600 hover:underline">PubMed</a>
                )}
                {researcher.googleScholar && (
                  <a href={researcher.googleScholar} target="_blank" rel="noopener noreferrer" className="block text-sm text-primary-600 hover:underline">Google Scholar</a>
                )}
                {researcher.linkedin && (
                  <a href={researcher.linkedin} target="_blank" rel="noopener noreferrer" className="block text-sm text-primary-600 hover:underline">LinkedIn</a>
                )}
                {researcher.personalWebsite && (
                  <a href={researcher.personalWebsite} target="_blank" rel="noopener noreferrer" className="block text-sm text-primary-600 hover:underline">Website</a>
                )}
              </div>
            </div>

            {/* Stats Card */}
            <div className="card mt-4">
              <h3 className="font-semibold text-gray-900 mb-3">Research Metrics</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-primary-50 rounded-lg p-3 text-center">
                  <div className="text-xl font-bold text-primary-700">{researcher.publicationLinks?.length || 0}</div>
                  <div className="text-xs text-gray-600">Publications</div>
                </div>
                <div className="bg-primary-50 rounded-lg p-3 text-center">
                  <div className="text-xl font-bold text-primary-700">{researcher.projects?.length || 0}</div>
                  <div className="text-xs text-gray-600">Projects</div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* About */}
                {researcher.longBio && (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">About</h3>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">{researcher.longBio}</p>
                  </div>
                )}

                {/* Research Interests */}
                {researcher.researchMission && (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Research Mission</h3>
                    <p className="text-gray-700">{researcher.researchMission}</p>
                  </div>
                )}

                {/* Expertise Tags */}
                {researcher.expertiseTags?.length > 0 && (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Areas of Expertise</h3>
                    <div className="flex flex-wrap gap-2">
                      {researcher.expertiseTags.map((et) => (
                        <span key={et.tag.id} className="tag-pill text-sm">{et.tag.name}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Publications */}
                {researcher.publicationLinks?.length > 0 && (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Recent Publications</h3>
                    <div className="space-y-3">
                      {researcher.publicationLinks.slice(0, 5).map((pl) => (
                        <div key={pl.publication.id} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                          <h4 className="font-medium text-gray-900 text-sm">{pl.publication.title}</h4>
                          <p className="text-xs text-gray-500 mt-1">
                            {pl.publication.journal && `${pl.publication.journal} · `}
                            {pl.publication.publicationDate && new Date(pl.publication.publicationDate).getFullYear()}
                            {pl.publication.citationCount > 0 && ` · ${pl.publication.citationCount} citations`}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Current Projects */}
                {researcher.projects?.length > 0 && (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Current Projects</h3>
                    <div className="space-y-3">
                      {researcher.projects.filter(p => p.project.status === 'active').slice(0, 3).map((p) => (
                        <div key={p.project.id} className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-green-500 mt-2 flex-shrink-0" />
                          <div>
                            <h4 className="font-medium text-gray-900 text-sm">{p.project.name}</h4>
                            {p.project.description && (
                              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{p.project.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Publications Tab */}
            {activeTab === 'publications' && (
              <div className="space-y-4">
                {researcher.publicationLinks?.length === 0 ? (
                  <p className="text-gray-500">No publications available.</p>
                ) : (
                  researcher.publicationLinks.map((pl) => (
                    <div key={pl.publication.id} className="card">
                      <h4 className="font-semibold text-gray-900">{pl.publication.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{pl.publication.authors}</p>
                      <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-500">
                        {pl.publication.journal && <span>{pl.publication.journal}</span>}
                        {pl.publication.publicationDate && (
                          <span>{new Date(pl.publication.publicationDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</span>
                        )}
                        {pl.publication.citationCount > 0 && <span>{pl.publication.citationCount} citations</span>}
                      </div>
                      {pl.publication.expertiseTags?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {pl.publication.expertiseTags.map((et) => (
                            <span key={et.tag.id} className="tag-pill text-xs">{et.tag.name}</span>
                          ))}
                        </div>
                      )}
                      {pl.publication.doi && (
                        <a href={`https://doi.org/${pl.publication.doi}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 hover:underline mt-2 inline-block">
                          DOI: {pl.publication.doi}
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Projects Tab */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                {researcher.projects?.length === 0 ? (
                  <p className="text-gray-500">No projects available.</p>
                ) : (
                  researcher.projects.map((p) => (
                    <div key={p.project.id} className="card">
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-2 h-2 rounded-full ${p.project.status === 'active' ? 'bg-green-500' : 'bg-gray-400'}`} />
                        <span className="text-xs font-medium text-gray-500 uppercase">{p.project.status}</span>
                        {p.role && <span className="text-xs text-gray-400">· {p.role}</span>}
                      </div>
                      <h4 className="font-semibold text-gray-900">{p.project.name}</h4>
                      {p.project.description && (
                        <p className="text-sm text-gray-600 mt-1">{p.project.description}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Expertise Tab */}
            {activeTab === 'expertise' && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Areas of Expertise</h3>
                {researcher.expertiseTags?.length === 0 ? (
                  <p className="text-gray-500">No expertise tags assigned.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {researcher.expertiseTags.map((et) => (
                      <div key={et.tag.id} className="bg-primary-50 rounded-lg p-3 text-center">
                        <span className="text-sm font-medium text-primary-700">{et.tag.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Services Tab */}
            {activeTab === 'services' && (
              <div className="space-y-4">
                {researcher.procedureServices?.length === 0 ? (
                  <p className="text-gray-500">No services listed.</p>
                ) : (
                  researcher.procedureServices.map((svc) => (
                    <div key={svc.id} className="card">
                      <h4 className="font-semibold text-gray-900">{svc.name}</h4>
                      {svc.description && <p className="text-sm text-gray-600 mt-1">{svc.description}</p>}
                      {svc.turnaroundTime && (
                        <p className="text-xs text-gray-500 mt-2">
                          Turnaround: {svc.turnaroundTime}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Media Tab */}
            {activeTab === 'media' && (
              <div>
                {researcher.mediaAssets?.length === 0 ? (
                  <p className="text-gray-500">No media available.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {researcher.mediaAssets.map((m: any) => (
                      <div key={m.id} className="card">
                        {m.mimeType?.startsWith('image/') ? (
                          <img
                            src={m.filePath?.startsWith('http') ? m.filePath : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}${m.filePath}`}
                            alt={m.caption || m.fileName}
                            className="w-full h-36 object-cover rounded-lg mb-2"
                          />
                        ) : (
                          <div className="w-full h-36 bg-gray-100 rounded-lg flex items-center justify-center mb-2">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                        <p className="text-xs text-gray-600 truncate">{m.caption || m.fileName}</p>
                        <span className="text-xs text-gray-400">{m.assetType}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collaboration Request Modal */}
      {showCollabForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Request Collaboration</h2>
              <p className="text-sm text-gray-500 mb-4">
                with {researcher.firstName} {researcher.lastName}
              </p>

              {collabSubmitted ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">✅</div>
                  <h3 className="text-lg font-semibold text-gray-900">Request Submitted!</h3>
                  <p className="text-sm text-gray-500 mt-1">Your collaboration request has been sent. The researcher or their department will review it.</p>
                  <button onClick={() => { setShowCollabForm(false); setCollabSubmitted(false); }} className="btn-primary mt-4 text-sm">Close</button>
                </div>
              ) : (
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  setCollabSubmitting(true);
                  const form = e.target as HTMLFormElement;
                  const data = {
                    researcherId: researcher.id,
                    requesterName: (form.elements.namedItem('requesterName') as HTMLInputElement).value,
                    requesterEmail: (form.elements.namedItem('requesterEmail') as HTMLInputElement).value,
                    organization: (form.elements.namedItem('organization') as HTMLInputElement).value,
                    requestType: (form.elements.namedItem('requestType') as HTMLSelectElement).value,
                    projectSummary: (form.elements.namedItem('projectSummary') as HTMLTextAreaElement).value,
                    timeline: (form.elements.namedItem('timeline') as HTMLInputElement).value,
                  };
                  try {
                    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
                    await fetch(`${API_BASE}/api/collaborations`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(data),
                    });
                    setCollabSubmitted(true);
                  } catch { alert('Error submitting request.'); }
                  finally { setCollabSubmitting(false); }
                }} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Your Name *</label>
                      <input name="requesterName" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Your Email *</label>
                      <input name="requesterEmail" type="email" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Organization</label>
                    <input name="organization" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Request Type *</label>
                    <select name="requestType" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                      <option value="">Select type...</option>
                      <option value="collaboration">Research Collaboration</option>
                      <option value="consultation">Expert Consultation</option>
                      <option value="study_team">Join Study Team</option>
                      <option value="mentorship">Mentorship</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Project Summary</label>
                    <textarea name="projectSummary" rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Brief description of your project or request..." />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Timeline</label>
                    <input name="timeline" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="e.g., 3-6 months, Q1 2027" />
                  </div>
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <button type="button" onClick={() => setShowCollabForm(false)} className="btn-secondary text-sm">Cancel</button>
                    <button type="submit" disabled={collabSubmitting} className="btn-primary text-sm disabled:opacity-50">
                      {collabSubmitting ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

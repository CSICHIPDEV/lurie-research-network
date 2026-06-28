'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getDepartment } from '@/lib/api';

interface Researcher {
  id: string;
  firstName: string;
  lastName: string;
  credentials?: string;
  title?: string;
  photoUrl?: string;
  shortBio?: string;
  verified: boolean;
  expertiseTags: { tag: { id: string; name: string } }[];
}

interface Publication {
  id: string;
  title: string;
  authors?: string;
  journal?: string;
  publicationDate?: string;
}

interface Project {
  id: string;
  name: string;
  description?: string;
  status: string;
}

interface Department {
  id: string;
  name: string;
  description?: string;
  researcherProfiles: Researcher[];
  publications: Publication[];
  projects: Project[];
}

export default function DepartmentDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [department, setDepartment] = useState<Department | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getDepartment(id)
      .then(setDepartment)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-center text-gray-500">Loading department...</div>;
  }

  if (!department) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <h2 className="text-xl font-semibold text-gray-900">Department not found</h2>
        <Link href="/departments" className="text-primary-600 hover:underline mt-2 inline-block">Back to departments</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-10">
        <Link href="/departments" className="text-sm text-primary-600 hover:underline mb-2 inline-block">
          ← All Departments
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-2">{department.name}</h1>
        {department.description && (
          <p className="text-gray-600 mt-3 max-w-3xl">{department.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Team Members */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Team Members ({department.researcherProfiles?.length || 0})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {department.researcherProfiles?.map((r) => (
              <Link
                key={r.id}
                href={`/directory/${r.id}`}
                className="card hover:shadow-md transition-shadow flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold flex-shrink-0">
                  {r.photoUrl ? (
                    <img src={r.photoUrl} alt="" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    `${r.firstName[0]}${r.lastName[0]}`
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-medium text-gray-900 text-sm">
                    {r.firstName} {r.lastName}
                    {r.credentials && <span className="text-gray-500 font-normal">, {r.credentials}</span>}
                  </h3>
                  {r.title && <p className="text-xs text-gray-600 truncate">{r.title}</p>}
                  {r.expertiseTags?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {r.expertiseTags.slice(0, 3).map((et) => (
                        <span key={et.tag.id} className="tag-pill text-xs">{et.tag.name}</span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {/* Publications */}
          {department.publications?.length > 0 && (
            <div className="mt-10">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Publications</h2>
              <div className="space-y-3">
                {department.publications.slice(0, 10).map((pub) => (
                  <div key={pub.id} className="card">
                    <h4 className="font-medium text-gray-900 text-sm">{pub.title}</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {pub.authors}
                      {pub.journal && ` · ${pub.journal}`}
                      {pub.publicationDate && ` · ${new Date(pub.publicationDate).getFullYear()}`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar - Projects */}
        <div className="lg:col-span-1">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Active Projects</h3>
            {department.projects?.length === 0 ? (
              <p className="text-sm text-gray-500">No active projects.</p>
            ) : (
              <div className="space-y-3">
                {department.projects.filter(p => p.status === 'active').map((proj) => (
                  <div key={proj.id} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                    <h4 className="font-medium text-gray-900 text-sm">{proj.name}</h4>
                    {proj.description && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{proj.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

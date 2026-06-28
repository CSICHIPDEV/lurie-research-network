'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getResearchers, getExpertiseTags, getDepartments } from '@/lib/api';

interface Researcher {
  id: string;
  firstName: string;
  lastName: string;
  credentials?: string;
  title?: string;
  institution?: string;
  shortBio?: string;
  photoUrl?: string;
  verified: boolean;
  department?: { id: string; name: string };
  expertiseTags: { id: string; name: string }[];
  publicationCount: number;
  projectCount: number;
}

export default function DirectoryPage() {
  const [researchers, setResearchers] = useState<Researcher[]>([]);
  const [tags, setTags] = useState<{ id: string; name: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    getExpertiseTags().then(setTags).catch(() => {});
    getDepartments().then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), pageSize: '12' };
    if (search) params.search = search;
    if (selectedDept) params.department = selectedDept;
    if (selectedTag) params.expertise = selectedTag;

    getResearchers(params)
      .then((res) => {
        setResearchers(res.data);
        setTotalPages(res.totalPages);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, selectedDept, selectedTag, page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Researcher Directory</h1>
        <p className="text-gray-600 mt-2">
          Discover researchers, their expertise, publications, and projects.
        </p>
      </div>

      {/* Filters */}
      <div className="card mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              placeholder="Name, title, institution..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <select
              value={selectedDept}
              onChange={(e) => { setSelectedDept(e.target.value); setPage(1); }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Expertise</label>
            <select
              value={selectedTag}
              onChange={(e) => { setSelectedTag(e.target.value); setPage(1); }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">All Expertise</option>
              {tags.map((t) => (
                <option key={t.id} value={t.name}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading researchers...</div>
      ) : researchers.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No researchers found matching your criteria.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {researchers.map((r) => (
              <Link
                key={r.id}
                href={`/directory/${r.id}`}
                className="card hover:shadow-md transition-shadow group"
              >
                {/* Photo + Name */}
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xl flex-shrink-0">
                    {r.photoUrl ? (
                      <img src={r.photoUrl} alt="" className="w-16 h-16 rounded-full object-cover" />
                    ) : (
                      `${r.firstName[0]}${r.lastName[0]}`
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors truncate">
                      {r.firstName} {r.lastName}
                      {r.credentials && (
                        <span className="text-gray-500 font-normal">, {r.credentials}</span>
                      )}
                    </h3>
                    {r.title && <p className="text-sm text-gray-600 truncate">{r.title}</p>}
                    {r.department && (
                      <p className="text-xs text-primary-600 mt-0.5">{r.department.name}</p>
                    )}
                    {r.verified && (
                      <span className="inline-flex items-center mt-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Verified
                      </span>
                    )}
                  </div>
                </div>

                {/* Bio */}
                {r.shortBio && (
                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">{r.shortBio}</p>
                )}

                {/* Tags */}
                {r.expertiseTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {r.expertiseTags.slice(0, 4).map((t) => (
                      <span key={t.id} className="tag-pill">{t.name}</span>
                    ))}
                    {r.expertiseTags.length > 4 && (
                      <span className="tag-pill">+{r.expertiseTags.length - 4}</span>
                    )}
                  </div>
                )}

                {/* Stats */}
                <div className="flex gap-4 text-xs text-gray-500 pt-3 border-t border-gray-100">
                  <span>{r.publicationCount} publications</span>
                  <span>{r.projectCount} projects</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="flex items-center px-4 text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

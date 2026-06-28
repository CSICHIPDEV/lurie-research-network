'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getPublications, getExpertiseTags, getDepartments } from '@/lib/api';

interface Publication {
  id: string;
  title: string;
  authors?: string;
  abstract?: string;
  journal?: string;
  publicationDate?: string;
  doi?: string;
  citationCount: number;
  department?: { id: string; name: string };
  researchers: { researcher: { id: string; firstName: string; lastName: string } }[];
  expertiseTags: { tag: { id: string; name: string } }[];
}

export default function PublicationsPage() {
  const [publications, setPublications] = useState<Publication[]>([]);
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

    getPublications(params)
      .then((res) => {
        setPublications(res.data);
        setTotalPages(res.totalPages);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, selectedDept, selectedTag, page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Publications Library</h1>
        <p className="text-gray-600 mt-2">
          Browse research papers, abstracts, and publications from our researchers.
        </p>
      </div>

      {/* Filters */}
      <div className="card mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              placeholder="Title, author, keyword..."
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

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading publications...</div>
      ) : publications.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No publications found.</div>
      ) : (
        <>
          <div className="space-y-4">
            {publications.map((pub) => (
              <div key={pub.id} className="card hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-gray-900">{pub.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{pub.authors}</p>
                <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                  {pub.journal && <span>{pub.journal}</span>}
                  {pub.publicationDate && (
                    <span>{new Date(pub.publicationDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</span>
                  )}
                  {pub.citationCount > 0 && <span>{pub.citationCount} citations</span>}
                </div>
                {pub.abstract && (
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{pub.abstract}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {pub.expertiseTags?.map((et) => (
                    <span key={et.tag.id} className="tag-pill text-xs">{et.tag.name}</span>
                  ))}
                  {pub.department && (
                    <Link href={`/departments/${pub.department.id}`} className="text-xs text-primary-600 hover:underline ml-auto">
                      {pub.department.name}
                    </Link>
                  )}
                </div>
                {pub.researchers?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-gray-500">
                    {pub.researchers.map((r) => (
                      <Link key={r.researcher.id} href={`/directory/${r.researcher.id}`} className="hover:text-primary-600">
                        {r.researcher.firstName} {r.researcher.lastName}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-50">Previous</button>
              <span className="flex items-center px-4 text-sm text-gray-600">Page {page} of {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm disabled:opacity-50">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

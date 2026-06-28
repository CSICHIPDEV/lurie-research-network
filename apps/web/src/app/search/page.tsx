'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { search } from '@/lib/api';

function SearchContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) return;
    setLoading(true);
    search(q)
      .then(setResults)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Search Results</h1>
        <p className="text-gray-600 mt-2">
          {q ? `Showing results for "${q}"` : 'Enter a search term to find researchers, publications, and departments.'}
        </p>
      </div>

      {!q ? (
        <div className="text-center py-12 text-gray-500">
          Use the search bar in the navigation to find content.
        </div>
      ) : loading ? (
        <div className="text-center py-12 text-gray-500">Searching...</div>
      ) : results ? (
        <div className="space-y-10">
          {/* Researchers */}
          {results.results.researchers?.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Researchers</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.results.researchers.map((r: any) => (
                  <Link key={r.id} href={`/directory/${r.id}`} className="card hover:shadow-md transition-shadow flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold flex-shrink-0 text-sm">
                      {r.firstName[0]}{r.lastName[0]}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-gray-900 text-sm">{r.firstName} {r.lastName}</h3>
                      {r.title && <p className="text-xs text-gray-600 truncate">{r.title}</p>}
                      {r.department && <p className="text-xs text-primary-600">{r.department.name}</p>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Publications */}
          {results.results.publications?.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Publications</h2>
              <div className="space-y-3">
                {results.results.publications.map((p: any) => (
                  <div key={p.id} className="card">
                    <h3 className="font-medium text-gray-900 text-sm">{p.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{p.authors}</p>
                    {p.journal && <p className="text-xs text-gray-400">{p.journal}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Departments */}
          {results.results.departments?.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Departments</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.results.departments.map((d: any) => (
                  <Link key={d.id} href={`/departments/${d.id}`} className="card hover:shadow-md transition-shadow">
                    <h3 className="font-medium text-gray-900">{d.name}</h3>
                    {d.description && <p className="text-sm text-gray-600 mt-1 line-clamp-2">{d.description}</p>}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {!results.results.researchers?.length && !results.results.publications?.length && !results.results.departments?.length && (
            <div className="text-center py-12 text-gray-500">No results found for &quot;{q}&quot;.</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading search...</div>}>
      <SearchContent />
    </Suspense>
  );
}

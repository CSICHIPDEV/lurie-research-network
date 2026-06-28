'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ProceduresPage() {
  const [procedures, setProcedures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/procedures?pageSize=50`)
      .then((r) => r.json())
      .then((res) => setProcedures(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = procedures.filter((p) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Procedures & Services</h1>
        <p className="text-gray-600 mt-2">Browse research procedures and services offered by our researchers.</p>
      </div>

      <input type="text" placeholder="Search procedures..." value={search} onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md border border-gray-300 rounded-lg px-3 py-2 text-sm mb-6 focus:ring-2 focus:ring-primary-500" />

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No procedures found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((svc) => (
            <div key={svc.id} className="card hover:shadow-md transition-shadow">
              <h3 className="font-semibold text-gray-900">{svc.name}</h3>
              {svc.description && <p className="text-sm text-gray-600 mt-2 line-clamp-3">{svc.description}</p>}
              <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-500">
                {svc.turnaroundTime && <span>⏱ {svc.turnaroundTime}</span>}
              </div>
              {svc.researcher && (
                <Link href={`/directory/${svc.researcher.id}`} className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
                    {svc.researcher.firstName[0]}{svc.researcher.lastName[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{svc.researcher.firstName} {svc.researcher.lastName}</p>
                    {svc.researcher.title && <p className="text-xs text-gray-500">{svc.researcher.title}</p>}
                  </div>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

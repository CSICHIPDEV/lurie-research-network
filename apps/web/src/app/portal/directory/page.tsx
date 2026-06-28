'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function PortalDirectory() {
  const [researchers, setResearchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch('/researchers?pageSize=50').then((r) => setResearchers(r.data)).finally(() => setLoading(false));
  }, []);

  const filtered = researchers.filter((r) =>
    !search || `${r.firstName} ${r.lastName} ${r.title || ''} ${r.department?.name || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Researcher Directory</h1>
      <input type="text" placeholder="Search researchers..." value={search} onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md border border-gray-300 rounded-lg px-3 py-2 text-sm mb-6 focus:ring-2 focus:ring-primary-500" />

      {loading ? <div className="text-gray-500">Loading...</div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((r) => (
            <Link key={r.id} href={`/directory/${r.id}`} className="card hover:shadow-md transition-shadow flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold flex-shrink-0 text-sm">
                {r.firstName[0]}{r.lastName[0]}
              </div>
              <div className="min-w-0">
                <h3 className="font-medium text-gray-900 text-sm">{r.firstName} {r.lastName}</h3>
                {r.title && <p className="text-xs text-gray-600 truncate">{r.title}</p>}
                {r.department && <p className="text-xs text-primary-600">{r.department.name}</p>}
                <div className="flex gap-2 mt-1 text-xs text-gray-400">
                  <span>{r.publicationCount} pubs</span>
                  <span>{r.projectCount} projects</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

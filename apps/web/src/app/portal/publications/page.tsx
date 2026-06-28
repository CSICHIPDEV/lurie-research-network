'use client';

import { useState, useEffect } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function PortalPublications() {
  const [publications, setPublications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch('/publications?pageSize=50').then((r) => setPublications(r.data)).finally(() => setLoading(false));
  }, []);

  const filtered = publications.filter((p) =>
    !search || p.title.toLowerCase().includes(search.toLowerCase()) || (p.authors || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Publications</h1>
      <input type="text" placeholder="Search publications..." value={search} onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md border border-gray-300 rounded-lg px-3 py-2 text-sm mb-6 focus:ring-2 focus:ring-primary-500" />

      {loading ? <div className="text-gray-500">Loading...</div> : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <div key={p.id} className="card">
              <h3 className="font-semibold text-gray-900 text-sm">{p.title}</h3>
              <p className="text-xs text-gray-500 mt-1">{p.authors}</p>
              <div className="flex gap-3 mt-1 text-xs text-gray-400">
                {p.journal && <span>{p.journal}</span>}
                {p.publicationDate && <span>{new Date(p.publicationDate).getFullYear()}</span>}
                {p.citationCount > 0 && <span>{p.citationCount} citations</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

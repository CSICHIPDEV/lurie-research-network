'use client';

import { useState, useEffect } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function PortalProjects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Use admin endpoint to get all projects
    const token = localStorage.getItem('rh_token');
    fetch(`${API_BASE}/api/admin/researchers?pageSize=100`, {
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    }).then((r) => r.json()).then(async (res) => {
      // Collect unique projects from all researchers
      const projectMap = new Map<string, any>();
      for (const r of res.data) {
        const detail = await apiFetch(`/researchers/${r.id}`);
        detail?.projects?.forEach((p: any) => {
          if (!projectMap.has(p.project.id)) {
            projectMap.set(p.project.id, { ...p.project, researchers: [] });
          }
          projectMap.get(p.project.id)!.researchers.push({
            id: r.id, firstName: r.firstName, lastName: r.lastName, role: p.role,
          });
        });
      }
      setProjects(Array.from(projectMap.values()));
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Projects</h1>
      {loading ? <div className="text-gray-500">Loading...</div> : projects.length === 0 ? (
        <div className="text-gray-500">No projects found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="card">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-2 h-2 rounded-full ${p.status === 'active' ? 'bg-green-500' : 'bg-gray-400'}`} />
                <span className="text-xs font-medium text-gray-500 uppercase">{p.status}</span>
              </div>
              <h3 className="font-semibold text-gray-900">{p.name}</h3>
              {p.description && <p className="text-sm text-gray-600 mt-1 line-clamp-2">{p.description}</p>}
              {p.researchers?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {p.researchers.map((r: any) => (
                    <span key={r.id} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      {r.firstName} {r.lastName}
                      {r.role && <span className="text-gray-400"> · {r.role}</span>}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string, options?: RequestInit) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

const STATUS_OPTIONS = ['submitted', 'under_review', 'assigned', 'in_discussion', 'accepted', 'declined', 'closed'];

export default function AdminCollaborationsPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadData(); }, [isAuthenticated, statusFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiFetch(`/collaborations/admin?${params.toString()}`);
      setRequests(res.data);
    } catch {} finally { setLoading(false); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    await apiFetch(`/collaborations/admin/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
    loadData();
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Collaboration Requests</h1>
        <button onClick={loadData} className="btn-secondary text-sm">Refresh</button>
      </div>

      <div className="card mb-6">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : requests.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No collaboration requests found.</div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                      req.status === 'submitted' ? 'bg-yellow-100 text-yellow-700' :
                      req.status === 'accepted' ? 'bg-green-100 text-green-700' :
                      req.status === 'declined' ? 'bg-red-100 text-red-700' :
                      req.status === 'closed' ? 'bg-gray-100 text-gray-600' :
                      'bg-blue-100 text-blue-700'
                    }`}>{req.status.replace(/_/g, ' ')}</span>
                    <span className="text-xs text-gray-400">{new Date(req.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="font-medium text-gray-900">{req.requesterName}</p>
                  <p className="text-sm text-gray-500">{req.requesterEmail} {req.organization && `· ${req.organization}`}</p>
                  <div className="mt-2 text-sm">
                    <span className="font-medium">Type:</span> {req.requestType.replace(/_/g, ' ')}
                    {req.researcher && (
                      <span className="ml-4">
                        <span className="font-medium">Researcher:</span> {req.researcher.firstName} {req.researcher.lastName}
                      </span>
                    )}
                  </div>
                  {req.projectSummary && <p className="text-sm text-gray-600 mt-2 line-clamp-2">{req.projectSummary}</p>}
                  {req.timeline && <p className="text-xs text-gray-400 mt-1">Timeline: {req.timeline}</p>}
                </div>

                <div className="flex-shrink-0">
                  <select
                    value={req.status}
                    onChange={(e) => handleStatusChange(req.id, e.target.value)}
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

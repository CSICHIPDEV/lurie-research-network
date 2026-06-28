'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string, options?: RequestInit) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function AdminApprovalsPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [queue, setQueue] = useState<{ profiles: any[]; publications: any[] }>({ profiles: [], publications: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profiles' | 'publications'>('profiles');

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadQueue(); }, [isAuthenticated]);

  const loadQueue = async () => {
    setLoading(true);
    try { setQueue(await apiFetch('/admin/approvals/queue')); } catch {} finally { setLoading(false); }
  };

  const handleAction = async (entityType: string, id: string, action: string) => {
    try {
      await apiFetch(`/admin/approvals/${entityType}/${id}/${action}`, { method: 'POST' });
      loadQueue();
    } catch { alert(`Error: ${action} failed`); }
  };

  if (!isAuthenticated) return null;

  const items = activeTab === 'profiles' ? queue.profiles : queue.publications;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Approval Queue</h1>
        <button onClick={loadQueue} className="btn-secondary text-sm">Refresh</button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('profiles')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'profiles' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Researcher Profiles ({queue.profiles.length})
        </button>
        <button
          onClick={() => setActiveTab('publications')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'publications' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Publications ({queue.publications.length})
        </button>
      </div>

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : items.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-4xl mb-3">✅</div>
          <p className="text-lg font-medium text-gray-700">Queue is clear</p>
          <p className="text-sm text-gray-500 mt-1">No items pending approval.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item: any) => (
            <div key={item.id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.status === 'submitted' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700'
                    }`}>{item.status}</span>
                    <span className="text-xs text-gray-400">
                      Updated {new Date(item.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {activeTab === 'profiles' ? (
                    <>
                      <h3 className="font-semibold text-gray-900">
                        {item.firstName} {item.lastName}
                        {item.credentials && <span className="text-gray-500 font-normal">, {item.credentials}</span>}
                      </h3>
                      {item.title && <p className="text-sm text-gray-600">{item.title}</p>}
                      {item.department && <p className="text-xs text-primary-600 mt-0.5">{item.department.name}</p>}
                      <Link href={`/directory/${item.id}`} className="text-xs text-primary-500 hover:underline mt-1 inline-block">
                        View public preview →
                      </Link>
                    </>
                  ) : (
                    <>
                      <h3 className="font-semibold text-gray-900 text-sm">{item.title}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{item.authors}</p>
                    </>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {item.status === 'submitted' && (
                    <>
                      <button onClick={() => handleAction(activeTab === 'profiles' ? 'researcher' : 'publication', item.id, 'request-changes')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 transition-colors">
                        Request Changes
                      </button>
                      <button onClick={() => handleAction(activeTab === 'profiles' ? 'researcher' : 'publication', item.id, 'approve')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-green-50 text-green-700 hover:bg-green-100 transition-colors">
                        Approve
                      </button>
                    </>
                  )}
                  {item.status === 'needs_changes' && (
                    <button onClick={() => handleAction(activeTab === 'profiles' ? 'researcher' : 'publication', item.id, 'submit')}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                      Re-submit
                    </button>
                  )}
                  {item.status === 'approved' && (
                    <button onClick={() => handleAction(activeTab === 'profiles' ? 'researcher' : 'publication', item.id, 'publish')}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors">
                      Publish
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

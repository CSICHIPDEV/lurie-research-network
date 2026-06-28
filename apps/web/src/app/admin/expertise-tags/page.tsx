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

export default function AdminExpertiseTagsPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadData(); }, [isAuthenticated]);

  const loadData = () => apiFetch('/admin/expertise-tags').then(setTags).finally(() => setLoading(false));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data = { name: (form.elements.namedItem('name') as HTMLInputElement).value, description: (form.elements.namedItem('description') as HTMLInputElement).value, category: (form.elements.namedItem('category') as HTMLInputElement).value };
    try {
      if (editing) await apiFetch(`/admin/expertise-tags/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
      else await apiFetch('/admin/expertise-tags', { method: 'POST', body: JSON.stringify(data) });
      setShowForm(false); setEditing(null); loadData();
    } catch { alert('Error saving tag'); }
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('Deactivate this tag?')) return;
    await apiFetch(`/admin/expertise-tags/${id}`, { method: 'DELETE' }); loadData();
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Expertise Tags</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary text-sm">+ New Tag</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Tag</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Name *</label><input name="name" defaultValue={editing?.name || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Category</label><input name="category" defaultValue={editing?.category || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Description</label><input name="description" defaultValue={editing?.description || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="flex justify-end gap-3 pt-4 border-t"><button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary text-sm">Cancel</button><button type="submit" className="btn-primary text-sm">{editing ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {tags.map((t) => (
            <div key={t.id} className={`card flex items-center justify-between ${!t.isActive ? 'opacity-50' : ''}`}>
              <div>
                <span className="font-medium text-gray-900 text-sm">{t.name}</span>
                <div className="text-xs text-gray-400 mt-0.5">{t._count?.researchers || 0} researchers · {t._count?.publications || 0} pubs</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setEditing(t); setShowForm(true); }} className="text-primary-600 hover:underline text-xs">Edit</button>
                {t.isActive && <button onClick={() => handleDeactivate(t.id)} className="text-red-600 hover:underline text-xs">Deactivate</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

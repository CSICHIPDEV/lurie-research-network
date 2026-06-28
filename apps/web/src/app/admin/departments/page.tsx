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

export default function AdminDepartmentsPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadData(); }, [isAuthenticated]);

  const loadData = () => apiFetch('/admin/departments').then(setDepartments).finally(() => setLoading(false));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data = { name: (form.elements.namedItem('name') as HTMLInputElement).value, description: (form.elements.namedItem('description') as HTMLTextAreaElement).value };
    try {
      if (editing) await apiFetch(`/admin/departments/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
      else await apiFetch('/admin/departments', { method: 'POST', body: JSON.stringify(data) });
      setShowForm(false); setEditing(null); loadData();
    } catch { alert('Error saving department'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this department? This may fail if researchers are assigned.')) return;
    try { await apiFetch(`/admin/departments/${id}`, { method: 'DELETE' }); loadData(); } catch { alert('Cannot delete: department has assigned researchers.'); }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary text-sm">+ New Department</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Department</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Name *</label><input name="name" defaultValue={editing?.name || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Description</label><textarea name="description" rows={3} defaultValue={editing?.description || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="flex justify-end gap-3 pt-4 border-t"><button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary text-sm">Cancel</button><button type="submit" className="btn-primary text-sm">{editing ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : (
        <div className="space-y-3">
          {departments.map((d) => (
            <div key={d.id} className="card flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{d.name}</h3>
                {d.description && <p className="text-sm text-gray-500 mt-0.5">{d.description}</p>}
                <div className="flex gap-3 mt-1 text-xs text-gray-400">
                  <span>{d._count?.researcherProfiles || 0} researchers</span>
                  <span>{d._count?.publications || 0} publications</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setEditing(d); setShowForm(true); }} className="text-primary-600 hover:underline text-xs">Edit</button>
                <button onClick={() => handleDelete(d.id)} className="text-red-600 hover:underline text-xs">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

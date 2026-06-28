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

export default function AdminProceduresPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [procedures, setProcedures] = useState<any[]>([]);
  const [researchers, setResearchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadData(); }, [isAuthenticated]);

  const loadData = async () => {
    try {
      const [procs, res] = await Promise.all([
        apiFetch('/admin/procedures'),
        apiFetch('/admin/researchers?pageSize=100'),
      ]);
      setProcedures(procs.data);
      setResearchers(res.data);
    } catch {} finally { setLoading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data: any = {
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
      turnaroundTime: (form.elements.namedItem('turnaroundTime') as HTMLInputElement).value,
      requiredForms: (form.elements.namedItem('requiredForms') as HTMLInputElement).value,
      internalContact: (form.elements.namedItem('internalContact') as HTMLInputElement).value,
      sopLink: (form.elements.namedItem('sopLink') as HTMLInputElement).value,
      visibility: (form.elements.namedItem('visibility') as HTMLSelectElement).value,
      researcherId: (form.elements.namedItem('researcherId') as HTMLSelectElement).value || null,
    };
    try {
      if (editing) await apiFetch(`/admin/procedures/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
      else await apiFetch('/admin/procedures', { method: 'POST', body: JSON.stringify(data) });
      setShowForm(false); setEditing(null); loadData();
    } catch { alert('Error saving procedure'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this procedure?')) return;
    await apiFetch(`/admin/procedures/${id}`, { method: 'DELETE' }); loadData();
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Procedures & Services</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary text-sm">+ New Procedure</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Procedure</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Name *</label><input name="name" defaultValue={editing?.name || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Description</label><textarea name="description" rows={3} defaultValue={editing?.description || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Turnaround Time</label><input name="turnaroundTime" defaultValue={editing?.turnaroundTime || ''} placeholder="2-3 business days" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Required Forms</label><input name="requiredForms" defaultValue={editing?.requiredForms || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Internal Contact</label><input name="internalContact" defaultValue={editing?.internalContact || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">SOP Link</label><input name="sopLink" defaultValue={editing?.sopLink || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Visibility</label><select name="visibility" defaultValue={editing?.visibility || 'internal'} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="public">Public</option><option value="internal">Internal</option></select></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Researcher</label><select name="researcherId" defaultValue={editing?.researcherId || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="">None</option>{researchers.map((r: any) => (<option key={r.id} value={r.id}>{r.firstName} {r.lastName}</option>))}</select></div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t"><button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary text-sm">Cancel</button><button type="submit" className="btn-primary text-sm">{editing ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : (
        <div className="space-y-3">
          {procedures.map((p) => (
            <div key={p.id} className="card flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-semibold text-gray-900 text-sm">{p.name}</h3>
                {p.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{p.description}</p>}
                <div className="flex gap-2 mt-1">
                  <span className="text-xs text-gray-400">{p.visibility}</span>
                  {p.turnaroundTime && <span className="text-xs text-gray-400">· {p.turnaroundTime}</span>}
                  {p.researcher && <span className="text-xs text-primary-600">· {p.researcher.firstName} {p.researcher.lastName}</span>}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => { setEditing(p); setShowForm(true); }} className="text-primary-600 hover:underline text-xs">Edit</button>
                <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:underline text-xs">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

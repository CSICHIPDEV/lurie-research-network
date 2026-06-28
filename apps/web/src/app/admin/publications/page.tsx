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

export default function AdminPublicationsPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [publications, setPublications] = useState<any[]>([]);
  const [researchers, setResearchers] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadData(); }, [isAuthenticated]);

  const loadData = async () => {
    try {
      const [pubs, res, t, deps] = await Promise.all([
        apiFetch('/admin/publications'),
        apiFetch('/admin/researchers?pageSize=100'),
        apiFetch('/admin/expertise-tags'),
        apiFetch('/admin/departments'),
      ]);
      setPublications(pubs.data); setResearchers(res.data); setTags(t); setDepartments(deps);
    } catch {} finally { setLoading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data: any = {
      title: (form.elements.namedItem('title') as HTMLInputElement).value,
      authors: (form.elements.namedItem('authors') as HTMLInputElement).value,
      abstract: (form.elements.namedItem('abstract') as HTMLTextAreaElement).value,
      journal: (form.elements.namedItem('journal') as HTMLInputElement).value,
      publicationDate: (form.elements.namedItem('publicationDate') as HTMLInputElement).value || null,
      doi: (form.elements.namedItem('doi') as HTMLInputElement).value,
      citationCount: parseInt((form.elements.namedItem('citationCount') as HTMLInputElement).value) || 0,
      visibility: (form.elements.namedItem('visibility') as HTMLSelectElement).value,
      status: (form.elements.namedItem('status') as HTMLSelectElement).value,
      departmentId: (form.elements.namedItem('departmentId') as HTMLSelectElement).value || null,
      researcherIds: Array.from(form.querySelectorAll('input[name="researcherIds"]:checked')).map((el: any) => el.value),
      expertiseTagIds: Array.from(form.querySelectorAll('input[name="expertiseTagIds"]:checked')).map((el: any) => el.value),
    };
    try {
      if (editing) await apiFetch(`/admin/publications/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
      else await apiFetch('/admin/publications', { method: 'POST', body: JSON.stringify(data) });
      setShowForm(false); setEditing(null); loadData();
    } catch { alert('Error saving publication'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this publication?')) return;
    await apiFetch(`/admin/publications/${id}`, { method: 'DELETE' }); loadData();
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Publications</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary text-sm">+ New Publication</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Publication</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Title *</label><input name="title" defaultValue={editing?.title || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Authors</label><input name="authors" defaultValue={editing?.authors || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Abstract</label><textarea name="abstract" rows={3} defaultValue={editing?.abstract || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Journal</label><input name="journal" defaultValue={editing?.journal || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Publication Date</label><input name="publicationDate" type="date" defaultValue={editing?.publicationDate?.split('T')[0] || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">DOI</label><input name="doi" defaultValue={editing?.doi || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Citations</label><input name="citationCount" type="number" defaultValue={editing?.citationCount || 0} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Visibility</label><select name="visibility" defaultValue={editing?.visibility || 'internal'} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="public">Public</option><option value="internal">Internal</option></select></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Status</label><select name="status" defaultValue={editing?.status || 'draft'} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="draft">Draft</option><option value="published">Published</option></select></div>
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Department</label><select name="departmentId" defaultValue={editing?.departmentId || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="">None</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Researchers</label><div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto border border-gray-200 rounded-lg p-3">{researchers.map((r: any) => (<label key={r.id} className="flex items-center gap-1 text-sm"><input type="checkbox" name="researcherIds" value={r.id} defaultChecked={editing?.researchers?.some((pr: any) => pr.researcher?.id === r.id || pr.researcherId === r.id)} className="rounded border-gray-300 text-primary-600" />{r.firstName} {r.lastName}</label>))}</div></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Expertise Tags</label><div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto border border-gray-200 rounded-lg p-3">{tags.map((t: any) => (<label key={t.id} className="flex items-center gap-1 text-sm"><input type="checkbox" name="expertiseTagIds" value={t.id} defaultChecked={editing?.expertiseTags?.some((et: any) => et.tag?.id === t.id || et.tagId === t.id)} className="rounded border-gray-300 text-primary-600" />{t.name}</label>))}</div></div>
              <div className="flex justify-end gap-3 pt-4 border-t"><button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary text-sm">Cancel</button><button type="submit" className="btn-primary text-sm">{editing ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : (
        <div className="space-y-3">
          {publications.map((p) => (
            <div key={p.id} className="card flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-semibold text-gray-900 text-sm">{p.title}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{p.authors}</p>
                <div className="flex gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{p.status}</span>
                  <span className="text-xs text-gray-400">{p.visibility}</span>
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

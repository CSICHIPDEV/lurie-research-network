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
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  }).then((r) => {
    if (!r.ok) throw new Error(`API error: ${r.status}`);
    return r.json();
  });
}

export default function AdminResearchersPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [researchers, setResearchers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/admin/login'); return; }
    loadData();
  }, [isAuthenticated]);

  const loadData = async () => {
    try {
      const [res, deps, t] = await Promise.all([
        apiFetch('/admin/researchers'),
        apiFetch('/admin/departments'),
        apiFetch('/admin/expertise-tags'),
      ]);
      setResearchers(res.data);
      setDepartments(deps);
      setTags(t);
    } catch {} finally { setLoading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const data: any = {
      firstName: (form.elements.namedItem('firstName') as HTMLInputElement).value,
      lastName: (form.elements.namedItem('lastName') as HTMLInputElement).value,
      credentials: (form.elements.namedItem('credentials') as HTMLInputElement).value,
      title: (form.elements.namedItem('title') as HTMLInputElement).value,
      institution: (form.elements.namedItem('institution') as HTMLInputElement).value,
      email: (form.elements.namedItem('email') as HTMLInputElement).value,
      shortBio: (form.elements.namedItem('shortBio') as HTMLTextAreaElement).value,
      longBio: (form.elements.namedItem('longBio') as HTMLTextAreaElement).value,
      departmentId: (form.elements.namedItem('departmentId') as HTMLSelectElement).value || null,
      status: (form.elements.namedItem('status') as HTMLSelectElement).value,
      visibility: (form.elements.namedItem('visibility') as HTMLSelectElement).value,
      verified: (form.elements.namedItem('verified') as HTMLInputElement).checked,
      expertiseTagIds: Array.from(
        form.querySelectorAll('input[name="expertiseTags"]:checked')
      ).map((el: any) => el.value),
    };

    try {
      setSaving(true);
      let profileId = editing?.id;
      if (editing) {
        await apiFetch(`/admin/researchers/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
      } else {
        const created = await apiFetch('/admin/researchers', { method: 'POST', body: JSON.stringify(data) });
        profileId = created.id;
      }

      // Upload photo if selected
      if (photoFile && profileId) {
        const formData = new FormData();
        formData.append('photo', photoFile);
        const token = localStorage.getItem('rh_token');
        await fetch(`${API_BASE}/api/admin/researchers/${profileId}/photo`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
      }

      setShowForm(false);
      setEditing(null);
      setPhotoFile(null);
      loadData();
    } catch (err) {
      alert('Error saving researcher');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (r: any) => {
    setEditing(r);
    setShowForm(true);
  };

  const handleArchive = async (id: string) => {
    if (!confirm('Archive this researcher?')) return;
    await apiFetch(`/admin/researchers/${id}`, { method: 'DELETE' });
    loadData();
  };

  const handleWorkflow = async (id: string, action: string) => {
    try {
      await apiFetch(`/admin/approvals/researcher/${id}/${action}`, { method: 'POST' });
      loadData();
    } catch { alert(`Error: ${action} failed`); }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Researchers</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary text-sm">
          + New Researcher
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-6 flex gap-4">
        <input
          type="text" placeholder="Search name or email..."
          value={search} onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-lg font-bold mb-4">{editing ? 'Edit Researcher' : 'New Researcher'}</h2>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">First Name *</label>
                    <input name="firstName" defaultValue={editing?.firstName || ''} required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Last Name *</label>
                    <input name="lastName" defaultValue={editing?.lastName || ''} required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Credentials</label>
                    <input name="credentials" defaultValue={editing?.credentials || ''}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
                    <input name="title" defaultValue={editing?.title || ''}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Institution</label>
                    <input name="institution" defaultValue={editing?.institution || ''}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                    <input name="email" type="email" defaultValue={editing?.email || ''}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Department</label>
                    <select name="departmentId" defaultValue={editing?.departmentId || ''}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                      <option value="">None</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                    <select name="status" defaultValue={editing?.status || 'draft'}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                      <option value="draft">Draft</option>
                      <option value="submitted">Submitted</option>
                      <option value="approved">Approved</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Visibility</label>
                    <select name="visibility" defaultValue={editing?.visibility || 'internal'}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                      <option value="public">Public</option>
                      <option value="internal">Internal</option>
                      <option value="department">Department</option>
                      <option value="admin">Admin Only</option>
                    </select>
                  </div>
                  <div className="flex items-center pt-5">
                    <input type="checkbox" name="verified" id="verified" defaultChecked={editing?.verified}
                      className="rounded border-gray-300 text-primary-600 mr-2" />
                    <label htmlFor="verified" className="text-xs font-medium text-gray-700">Verified</label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Profile Photo</label>
                  <div className="flex items-center gap-4">
                    {(editing?.photoUrl || photoFile) ? (
                      <img
                        src={photoFile ? URL.createObjectURL(photoFile) : `${API_BASE}${editing.photoUrl}`}
                        alt="Preview"
                        className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-lg">
                        {editing ? `${editing.firstName?.[0] || ''}${editing.lastName?.[0] || ''}` : '?'}
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Short Bio</label>
                  <textarea name="shortBio" rows={2} defaultValue={editing?.shortBio || ''}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Long Bio</label>
                  <textarea name="longBio" rows={3} defaultValue={editing?.longBio || ''}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Expertise Tags</label>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-3">
                    {tags.map((t) => (
                      <label key={t.id} className="flex items-center gap-1 text-sm">
                        <input type="checkbox" name="expertiseTags" value={t.id}
                          defaultChecked={editing?.expertiseTags?.some((et: any) => et.tag?.id === t.id || et.tagId === t.id)}
                          className="rounded border-gray-300 text-primary-600" />
                        {t.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button type="button" onClick={() => { setShowForm(false); setEditing(null); setPhotoFile(null); }}
                    className="btn-secondary text-sm">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary text-sm disabled:opacity-50">
                    {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading...</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="py-3 px-3 font-medium text-gray-600">Name</th>
                <th className="py-3 px-3 font-medium text-gray-600">Title</th>
                <th className="py-3 px-3 font-medium text-gray-600">Department</th>
                <th className="py-3 px-3 font-medium text-gray-600">Status</th>
                <th className="py-3 px-3 font-medium text-gray-600">Visibility</th>
                <th className="py-3 px-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {researchers.filter((r) => {
                if (search && !`${r.firstName} ${r.lastName} ${r.email}`.toLowerCase().includes(search.toLowerCase())) return false;
                if (statusFilter && r.status !== statusFilter) return false;
                return true;
              }).map((r) => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-3">
                    <div className="font-medium text-gray-900">{r.firstName} {r.lastName}</div>
                    <div className="text-xs text-gray-500">{r.email}</div>
                  </td>
                  <td className="py-3 px-3 text-gray-600">{r.title || '—'}</td>
                  <td className="py-3 px-3 text-gray-600">{r.department?.name || '—'}</td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                      r.status === 'published' ? 'bg-green-100 text-green-700' :
                      r.status === 'draft' ? 'bg-gray-100 text-gray-600' :
                      r.status === 'archived' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{r.status}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                      r.visibility === 'public' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                    }`}>{r.visibility}</span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => handleEdit(r)} className="text-primary-600 hover:underline text-xs">Edit</button>
                      {r.status === 'draft' && (
                        <button onClick={() => handleWorkflow(r.id, 'submit')} className="text-yellow-600 hover:underline text-xs">Submit</button>
                      )}
                      {r.status === 'submitted' && (
                        <button onClick={() => handleWorkflow(r.id, 'approve')} className="text-green-600 hover:underline text-xs">Approve</button>
                      )}
                      {r.status === 'approved' && (
                        <button onClick={() => handleWorkflow(r.id, 'publish')} className="text-blue-600 hover:underline text-xs">Publish</button>
                      )}
                      {r.status === 'published' && (
                        <button onClick={() => handleWorkflow(r.id, 'unpublish')} className="text-orange-600 hover:underline text-xs">Unpublish</button>
                      )}
                      <button onClick={() => handleArchive(r.id)} className="text-red-600 hover:underline text-xs">Archive</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

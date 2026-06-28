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

const ROLES = ['super_admin', 'research_admin', 'department_admin', 'researcher', 'viewer'];

export default function AdminUsersPage() {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadUsers(); }, [isAuthenticated, roleFilter]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.set('role', roleFilter);
      if (search) params.set('search', search);
      const res = await apiFetch(`/admin/users?${params.toString()}`);
      setUsers(res.data);
    } catch {} finally { setLoading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    const form = e.target as HTMLFormElement;
    const data: any = {
      email: (form.elements.namedItem('email') as HTMLInputElement).value,
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      role: (form.elements.namedItem('role') as HTMLSelectElement).value,
      isActive: (form.elements.namedItem('isActive') as HTMLInputElement).checked,
    };
    const password = (form.elements.namedItem('password') as HTMLInputElement).value;
    if (password) data.password = password;

    try {
      if (editing) {
        await apiFetch(`/admin/users/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
        setMessage('User updated!');
      } else {
        if (!password) { setMessage('Password is required for new users'); setSaving(false); return; }
        await apiFetch('/admin/users', { method: 'POST', body: JSON.stringify(data) });
        setMessage('User created!');
      }
      setShowForm(false); setEditing(null); loadUsers();
    } catch (err: any) { setMessage('Error: ' + (err.message || 'Save failed')); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Permanently delete this user? This cannot be undone.')) return;
    try { await apiFetch(`/admin/users/${id}`, { method: 'DELETE' }); loadUsers(); }
    catch { alert('Cannot delete this user.'); }
  };

  const handleResetPassword = async (id: string) => {
    const pw = prompt('Enter new password (min 6 characters):');
    if (!pw || pw.length < 6) return;
    try {
      await apiFetch(`/admin/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ password: pw }) });
      alert('Password reset successfully.');
    } catch { alert('Failed to reset password.'); }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); setMessage(''); }} className="btn-primary text-sm">+ New User</button>
      </div>

      {message && <div className={`text-sm p-3 rounded-lg mb-4 ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>{message}</div>}

      {/* Filters */}
      <div className="card mb-6 flex gap-4">
        <input type="text" placeholder="Search name or email..." value={search}
          onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1" />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="">All Roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit User' : 'New User'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Name *</label><input name="name" defaultValue={editing?.name || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Email *</label><input name="email" type="email" defaultValue={editing?.email || ''} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Password {editing ? '(leave blank to keep)' : '*'}</label><input name="password" type="password" required={!editing} minLength={6} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-medium text-gray-700 mb-1">Role</label><select name="role" defaultValue={editing?.role || 'researcher'} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">{ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
                <div className="flex items-center pt-5"><input type="checkbox" name="isActive" id="isActive" defaultChecked={editing?.isActive !== false} className="rounded border-gray-300 text-primary-600 mr-2" /><label htmlFor="isActive" className="text-xs font-medium text-gray-700">Active</label></div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t"><button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary text-sm">Cancel</button><button type="submit" disabled={saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Users Table */}
      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="py-3 px-3 font-medium text-gray-600">User</th>
                <th className="py-3 px-3 font-medium text-gray-600">Role</th>
                <th className="py-3 px-3 font-medium text-gray-600">Profile</th>
                <th className="py-3 px-3 font-medium text-gray-600">Status</th>
                <th className="py-3 px-3 font-medium text-gray-600">Created</th>
                <th className="py-3 px-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-3">
                    <div className="font-medium text-gray-900">{u.name}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700">{u.role.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="py-3 px-3 text-gray-600 text-xs">
                    {u.researcherProfile ? `${u.researcherProfile.firstName} ${u.researcherProfile.lastName}` : '—'}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{u.isActive ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td className="py-3 px-3 text-xs text-gray-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-3">
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => { setEditing(u); setShowForm(true); setMessage(''); }} className="text-primary-600 hover:underline text-xs">Edit</button>
                      <button onClick={() => handleResetPassword(u.id)} className="text-yellow-600 hover:underline text-xs">Reset PW</button>
                      {u.id !== user?.id && <button onClick={() => handleDelete(u.id)} className="text-red-600 hover:underline text-xs">Delete</button>}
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

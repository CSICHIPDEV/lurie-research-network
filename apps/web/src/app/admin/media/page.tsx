'use client';

import { useState, useEffect, useRef } from 'react';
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

export default function AdminMediaPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [media, setMedia] = useState<any[]>([]);
  const [researchers, setResearchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState('');
  const [selectedResearcher, setSelectedResearcher] = useState('');
  const [visibility, setVisibility] = useState('internal');
  const [assetType, setAssetType] = useState('image');
  const [filterResearcher, setFilterResearcher] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!isAuthenticated) { router.push('/admin/login'); return; } loadData(); }, [isAuthenticated, filterResearcher]);

  const loadData = async () => {
    try {
      const params = new URLSearchParams();
      if (filterResearcher) params.set('researcherId', filterResearcher);
      const [med, res] = await Promise.all([
        apiFetch(`/admin/media?${params.toString()}`),
        apiFetch('/admin/researchers?pageSize=100'),
      ]);
      setMedia(med.data);
      setResearchers(res.data);
    } catch {} finally { setLoading(false); }
  };

  const handleUpload = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('caption', caption);
    formData.append('assetType', assetType);
    formData.append('visibility', visibility);
    if (selectedResearcher) formData.append('researcherId', selectedResearcher);

    const token = localStorage.getItem('rh_token');
    try {
      await fetch(`${API_BASE}/api/admin/media/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      setCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadData();
    } catch { alert('Upload failed'); }
    finally { setUploading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this media?')) return;
    await apiFetch(`/admin/media/${id}`, { method: 'DELETE' });
    loadData();
  };

  const getFileUrl = (path: string) => {
    if (path.startsWith('http')) return path;
    return `${API_BASE}${path}`;
  };

  if (!isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Media Gallery</h1>

      {/* Upload Section */}
      <div className="card mb-8">
        <h3 className="font-semibold text-gray-900 mb-4">Upload Media</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">File (max 50MB)</label>
            <input ref={fileInputRef} type="file" accept="image/*,video/*,.pdf,.ppt,.pptx,.doc,.docx"
              className="text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Caption</label>
            <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Optional caption..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
            <select value={assetType} onChange={(e) => setAssetType(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="poster">Poster</option>
              <option value="presentation">Presentation</option>
              <option value="document">Document</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Visibility</label>
            <select value={visibility} onChange={(e) => setVisibility(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="public">Public</option>
              <option value="internal">Internal</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Researcher (optional)</label>
            <select value={selectedResearcher} onChange={(e) => setSelectedResearcher(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">None</option>
              {researchers.map((r: any) => (
                <option key={r.id} value={r.id}>{r.firstName} {r.lastName}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={handleUpload} disabled={uploading} className="btn-primary text-sm disabled:opacity-50">
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="mb-6">
        <select value={filterResearcher} onChange={(e) => setFilterResearcher(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="">All Researchers</option>
          {researchers.map((r: any) => (
            <option key={r.id} value={r.id}>{r.firstName} {r.lastName}</option>
          ))}
        </select>
      </div>

      {/* Gallery Grid */}
      {loading ? <div className="text-center py-12 text-gray-500">Loading...</div> : media.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No media uploaded yet.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {media.map((m) => (
            <div key={m.id} className="card group relative">
              {m.mimeType?.startsWith('image/') ? (
                <img src={getFileUrl(m.filePath)} alt={m.caption || m.fileName}
                  className="w-full h-40 object-cover rounded-lg mb-2" />
              ) : (
                <div className="w-full h-40 bg-gray-100 rounded-lg flex items-center justify-center mb-2">
                  <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
              <p className="text-xs text-gray-600 truncate">{m.caption || m.fileName}</p>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-xs text-gray-400">{m.assetType}</span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-400">{m.visibility}</span>
              </div>
              {m.researcher && (
                <p className="text-xs text-primary-600 mt-0.5">{m.researcher.firstName} {m.researcher.lastName}</p>
              )}
              <button onClick={() => handleDelete(m.id)}
                className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

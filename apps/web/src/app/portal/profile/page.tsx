'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string, options?: RequestInit) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function PortalProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [activeSection, setActiveSection] = useState<'profile' | 'publications' | 'security'>('profile');

  // Publication form state
  const [showPubForm, setShowPubForm] = useState(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubAuthors, setPubAuthors] = useState('');
  const [pubJournal, setPubJournal] = useState('');
  const [pubDate, setPubDate] = useState('');
  const [pubDoi, setPubDoi] = useState('');
  const [pubLink, setPubLink] = useState('');
  const [pubAbstract, setPubAbstract] = useState('');
  const [pubSaving, setPubSaving] = useState(false);

  // Photo upload state
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoMessage, setPhotoMessage] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = () => {
    setLoading(true);
    apiFetch('/me').then((d) => setProfile(d.profile)).finally(() => setLoading(false));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    const form = e.target as HTMLFormElement;
    const data: any = {};
    ['firstName', 'lastName', 'credentials', 'title', 'shortBio', 'longBio', 'phone', 'officeLocation', 'orcid', 'linkedin', 'personalWebsite'].forEach((f) => {
      data[f] = (form.elements.namedItem(f) as HTMLInputElement | HTMLTextAreaElement)?.value || '';
    });
    try {
      const updated = await apiFetch('/me/profile', { method: 'PUT', body: JSON.stringify(data) });
      setProfile(updated);
      setMessage('Profile saved successfully!');
    } catch { setMessage('Error saving profile.'); }
    finally { setSaving(false); }
  };

  const handleAddPublication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTitle.trim()) return;
    setPubSaving(true);
    try {
      await apiFetch('/me/publications', {
        method: 'POST',
        body: JSON.stringify({
          title: pubTitle,
          authors: pubAuthors || null,
          journal: pubJournal || null,
          publicationDate: pubDate || null,
          doi: pubDoi || null,
          externalLink: pubLink || null,
          abstract: pubAbstract || null,
        }),
      });
      setShowPubForm(false);
      setPubTitle(''); setPubAuthors(''); setPubJournal(''); setPubDate('');
      setPubDoi(''); setPubLink(''); setPubAbstract('');
      loadProfile();
    } catch { alert('Error adding publication. Make sure you have created your profile first.'); }
    finally { setPubSaving(false); }
  };

  const handleRemovePublication = async (id: string) => {
    if (!confirm('Remove this publication from your profile?')) return;
    try {
      await apiFetch(`/me/publications/${id}`, { method: 'DELETE' });
      loadProfile();
    } catch { alert('Error removing publication.'); }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setPhotoMessage('Photo must be under 5MB.'); return; }
    setPhotoUploading(true);
    setPhotoMessage('');
    const token = localStorage.getItem('rh_token');
    const formData = new FormData();
    formData.append('photo', file);
    try {
      const res = await fetch(`${API_BASE}/api/me/photo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setPhotoMessage('Photo uploaded!');
      loadProfile();
    } catch { setPhotoMessage('Error uploading photo.'); }
    finally { setPhotoUploading(false); }
  };

  if (loading) return <div className="text-gray-500">Loading...</div>;

  const publications = profile?.publicationLinks?.map((pl: any) => pl.publication) || [];

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Profile</h1>
      {message && <div className={`text-sm p-3 rounded-lg mb-4 ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>{message}</div>}

      {/* Section Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button onClick={() => setActiveSection('profile')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeSection === 'profile' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          Profile Details
        </button>
        <button onClick={() => setActiveSection('publications')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeSection === 'publications' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          My Publications ({publications.length})
        </button>
        <button onClick={() => setActiveSection('security')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeSection === 'security' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          Security
        </button>
      </div>

      {/* Profile Section */}
      {activeSection === 'profile' && (
        <form onSubmit={handleSave} className="space-y-4">
          {/* Photo Upload */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Profile Photo</h3>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                {profile?.photoUrl ? (
                  <img src={profile.photoUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-bold text-slate-300">{profile?.firstName?.[0]}{profile?.lastName?.[0]}</span>
                )}
              </div>
              <div>
                <label className="btn-secondary text-sm cursor-pointer">
                  {photoUploading ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" disabled={photoUploading} />
                </label>
                <p className="text-xs text-slate-500 mt-1">JPEG or PNG, max 5MB</p>
                {photoMessage && <p className={`text-xs mt-1 ${photoMessage.includes('Error') ? 'text-red-500' : 'text-green-600'}`}>{photoMessage}</p>}
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Basic Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">First Name</label><input name="firstName" defaultValue={profile?.firstName || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Last Name</label><input name="lastName" defaultValue={profile?.lastName || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Credentials</label><input name="credentials" defaultValue={profile?.credentials || ''} placeholder="MD, PhD" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Title</label><input name="title" defaultValue={profile?.title || ''} placeholder="Senior Researcher" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Bio</h3>
            <div><label className="block text-xs font-medium text-gray-700 mb-1">Short Bio</label><textarea name="shortBio" rows={2} defaultValue={profile?.shortBio || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
            <div className="mt-3"><label className="block text-xs font-medium text-gray-700 mb-1">Long Bio</label><textarea name="longBio" rows={4} defaultValue={profile?.longBio || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Contact & Links</h3>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Phone</label><input name="phone" defaultValue={profile?.phone || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">Office Location</label><input name="officeLocation" defaultValue={profile?.officeLocation || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">ORCID</label><input name="orcid" defaultValue={profile?.orcid || ''} placeholder="https://orcid.org/..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-medium text-gray-700 mb-1">LinkedIn</label><input name="linkedin" defaultValue={profile?.linkedin || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="col-span-2"><label className="block text-xs font-medium text-gray-700 mb-1">Personal Website</label><input name="personalWebsite" defaultValue={profile?.personalWebsite || ''} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Publications Section */}
      {activeSection === 'publications' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">My Publications</h3>
            <button onClick={() => setShowPubForm(true)} className="btn-primary text-sm">+ Add Publication</button>
          </div>

          {/* Add Publication Form */}
          {showPubForm && (
            <div className="card mb-6 border-2 border-primary-200">
              <h4 className="font-semibold text-gray-900 mb-4">Add New Publication</h4>
              <form onSubmit={handleAddPublication} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Title *</label>
                  <input value={pubTitle} onChange={(e) => setPubTitle(e.target.value)} required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Publication title" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Authors</label>
                    <input value={pubAuthors} onChange={(e) => setPubAuthors(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Smith J, Doe A, et al." />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Journal</label>
                    <input value={pubJournal} onChange={(e) => setPubJournal(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Journal name" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Publication Date</label>
                    <input type="date" value={pubDate} onChange={(e) => setPubDate(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">DOI</label>
                    <input value={pubDoi} onChange={(e) => setPubDoi(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="10.1000/..." />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">External Link</label>
                  <input value={pubLink} onChange={(e) => setPubLink(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="https://doi.org/... or PubMed link" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Abstract</label>
                  <textarea value={pubAbstract} onChange={(e) => setPubAbstract(e.target.value)} rows={3}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Brief abstract..." />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowPubForm(false)} className="btn-secondary text-sm">Cancel</button>
                  <button type="submit" disabled={pubSaving} className="btn-primary text-sm disabled:opacity-50">
                    {pubSaving ? 'Adding...' : 'Add Publication'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Publications List */}
          {publications.length === 0 && !showPubForm ? (
            <div className="text-center py-12 text-gray-500">
              <p className="mb-2">No publications added yet.</p>
              <p className="text-sm">Click &quot;Add Publication&quot; to link your research papers, or use the Import tool to pull from PubMed/ORCID.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {publications.map((pub: any) => (
                <div key={pub.id} className="card flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h4 className="font-medium text-gray-900 text-sm">{pub.title}</h4>
                    {pub.authors && <p className="text-xs text-gray-500 mt-0.5">{pub.authors}</p>}
                    <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-400">
                      {pub.journal && <span>{pub.journal}</span>}
                      {pub.publicationDate && <span>{new Date(pub.publicationDate).getFullYear()}</span>}
                      {pub.doi && <span>DOI: {pub.doi}</span>}
                    </div>
                    <div className="flex gap-2 mt-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${pub.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{pub.status}</span>
                      {pub.externalLink && (
                        <a href={pub.externalLink} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-primary-600 hover:underline">View Link →</a>
                      )}
                    </div>
                  </div>
                  <button onClick={() => handleRemovePublication(pub.id)}
                    className="text-red-500 hover:text-red-700 text-xs flex-shrink-0 mt-1">Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Security Section */}
      {activeSection === 'security' && (
        <ChangePasswordSection />
      )}
    </div>
  );
}

function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { setMessage('New passwords do not match.'); return; }
    if (newPassword.length < 6) { setMessage('Password must be at least 6 characters.'); return; }
    setSaving(true);
    setMessage('');
    const token = localStorage.getItem('rh_token');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/me/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Failed'); }
      setMessage('Password changed successfully!');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err: any) { setMessage(err.message || 'Error changing password.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-md">
      <h3 className="font-semibold text-gray-900 mb-4">Change Password</h3>
      {message && <div className={`text-sm p-3 rounded-lg mb-4 ${message.includes('success') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{message}</div>}
      <form onSubmit={handleChangePassword} className="card space-y-4">
        <div><label className="block text-xs font-medium text-gray-700 mb-1">Current Password</label><input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
        <div><label className="block text-xs font-medium text-gray-700 mb-1">New Password</label><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
        <div><label className="block text-xs font-medium text-gray-700 mb-1">Confirm New Password</label><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
        <button type="submit" disabled={saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Changing...' : 'Change Password'}</button>
      </form>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function PortalDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({ researchers: 0, publications: 0, departments: 0 });

  useEffect(() => {
    apiFetch('/me').then((data) => setProfile(data.profile)).catch(() => {});
    Promise.all([
      apiFetch('/researchers?pageSize=1'),
      apiFetch('/publications?pageSize=1'),
      apiFetch('/departments'),
    ]).then(([r, p, d]) => {
      setStats({ researchers: r.total, publications: p.total, departments: d.length });
    }).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
        <p className="text-gray-600 mt-1">ResearchHub Internal Portal</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Researchers', value: stats.researchers, href: '/portal/directory', color: 'bg-blue-50 text-blue-700' },
          { label: 'Publications', value: stats.publications, href: '/portal/publications', color: 'bg-purple-50 text-purple-700' },
          { label: 'Departments', value: stats.departments, href: '/portal/directory', color: 'bg-green-50 text-green-700' },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="card hover:shadow-md transition-shadow">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold mb-3 ${s.color}`}>{s.value}</div>
            <h3 className="font-semibold text-gray-900">{s.label}</h3>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <Link href="/portal/profile" className="block text-sm text-primary-600 hover:underline">Edit My Profile</Link>
            <Link href="/portal/directory" className="block text-sm text-primary-600 hover:underline">Browse Researcher Directory</Link>
            <Link href="/portal/publications" className="block text-sm text-primary-600 hover:underline">View Publications</Link>
            <Link href="/" className="block text-sm text-primary-600 hover:underline">View Public Site</Link>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">My Profile Status</h3>
          {profile ? (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                  profile.status === 'published' ? 'bg-green-100 text-green-700' :
                  profile.status === 'draft' ? 'bg-gray-100 text-gray-600' :
                  'bg-yellow-100 text-yellow-700'
                }`}>{profile.status}</span>
                <span className="text-xs text-gray-500">{profile.visibility}</span>
              </div>
              <p className="text-sm text-gray-600">
                {profile.firstName} {profile.lastName}
                {profile.title && ` — ${profile.title}`}
              </p>
              <Link href="/portal/profile" className="text-xs text-primary-600 hover:underline mt-2 inline-block">
                {profile.status === 'draft' ? 'Complete your profile →' : 'Update profile →'}
              </Link>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-2">You don&apos;t have a researcher profile yet.</p>
              <Link href="/portal/profile" className="text-sm text-primary-600 hover:underline">Create Profile →</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

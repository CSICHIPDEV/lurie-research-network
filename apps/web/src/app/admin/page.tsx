'use client';

import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string) {
  const token = localStorage.getItem('rh_token');
  return fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function AdminDashboardPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/admin/login'); return; }
    apiFetch('/admin/dashboard').then(setMetrics).catch(() => {}).finally(() => setLoading(false));
  }, [isAuthenticated, router]);

  if (!isAuthenticated) return null;

  const c = metrics?.counts || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {[
          { label: 'Researchers', value: c.researchers, sub: `${c.publishedResearchers || 0} published`, href: '/admin/researchers', color: 'bg-blue-50 text-blue-700' },
          { label: 'Publications', value: c.publications, href: '/admin/publications', color: 'bg-purple-50 text-purple-700' },
          { label: 'Departments', value: c.departments, href: '/admin/departments', color: 'bg-green-50 text-green-700' },
          { label: 'Projects', value: c.projects, href: '/admin/researchers', color: 'bg-teal-50 text-teal-700' },
          { label: 'Procedures', value: c.procedures, href: '/admin/procedures', color: 'bg-indigo-50 text-indigo-700' },
          { label: 'Media', value: c.media, href: '/admin/media', color: 'bg-pink-50 text-pink-700' },
        ].map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="card hover:shadow-md transition-shadow text-center">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold mx-auto mb-2 ${kpi.color}`}>
              {loading ? '...' : kpi.value ?? 0}
            </div>
            <h3 className="font-semibold text-gray-900 text-sm">{kpi.label}</h3>
            {kpi.sub && <p className="text-xs text-gray-400 mt-0.5">{kpi.sub}</p>}
          </Link>
        ))}
      </div>

      {/* Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link href="/admin/approvals" className={`card hover:shadow-md transition-shadow ${(c.pendingApprovals || 0) > 0 ? 'border-l-4 border-yellow-400' : ''}`}>
          <div className="flex items-center justify-between">
            <div><h3 className="font-semibold text-gray-900 text-sm">Pending Approvals</h3><p className="text-2xl font-bold text-yellow-600 mt-1">{c.pendingApprovals || 0}</p></div>
            <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-700 font-bold">!</div>
          </div>
        </Link>
        <Link href="/admin/collaborations" className={`card hover:shadow-md transition-shadow ${(c.pendingCollaborations || 0) > 0 ? 'border-l-4 border-blue-400' : ''}`}>
          <div className="flex items-center justify-between">
            <div><h3 className="font-semibold text-gray-900 text-sm">Collaboration Requests</h3><p className="text-2xl font-bold text-blue-600 mt-1">{c.pendingCollaborations || 0}</p></div>
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">@</div>
          </div>
        </Link>
        <Link href="/admin/researchers" className="card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div><h3 className="font-semibold text-gray-900 text-sm">Draft Profiles</h3><p className="text-2xl font-bold text-gray-600 mt-1">{c.draftResearchers || 0}</p></div>
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 font-bold">📝</div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Department Breakdown */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Department Breakdown</h3>
          {loading ? <div className="text-gray-500 text-sm">Loading...</div> : (
            <div className="space-y-3">
              {(metrics?.departments || []).map((d: any) => (
                <div key={d.id} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{d.name}</span>
                  <div className="flex gap-3 text-xs text-gray-400">
                    <span>{d.researchers} researchers</span>
                    <span>{d.publications} pubs</span>
                    <span>{d.projects} projects</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Recent Activity</h3>
          {loading ? <div className="text-gray-500 text-sm">Loading...</div> : (
            <div className="space-y-2">
              {(metrics?.recentActivity || []).slice(0, 8).map((log: any) => (
                <div key={log.id} className="flex items-center gap-2 text-sm">
                  <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-medium ${
                    log.action === 'create' ? 'bg-green-100 text-green-700' : log.action === 'update' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                  }`}>{log.action}</span>
                  <span className="text-gray-600">{log.entityType}</span>
                  <span className="text-gray-400 text-xs ml-auto">{new Date(log.createdAt).toLocaleTimeString()}</span>
                </div>
              ))}
              {(!metrics?.recentActivity || metrics.recentActivity.length === 0) && <p className="text-sm text-gray-400">No recent activity.</p>}
            </div>
          )}
        </div>
      </div>

      {/* Quick Links */}
      <div className="mt-8">
        <h3 className="font-semibold text-gray-900 mb-4">Quick Links</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { label: 'Researchers', href: '/admin/researchers' }, { label: 'Departments', href: '/admin/departments' },
            { label: 'Publications', href: '/admin/publications' }, { label: 'Tags', href: '/admin/expertise-tags' },
            { label: 'Approvals', href: '/admin/approvals' }, { label: 'Collaborations', href: '/admin/collaborations' },
            { label: 'Procedures', href: '/admin/procedures' }, { label: 'Media', href: '/admin/media' },
            { label: 'Import', href: '/admin/import' }, { label: 'Audit Logs', href: '/admin/audit-logs' },
            { label: 'View Site', href: '/' }, { label: 'Portal', href: '/portal' },
          ].map((link) => (
            <Link key={link.href} href={link.href} className="text-sm text-gray-600 hover:text-primary-700 hover:bg-primary-50 px-3 py-2 rounded-lg transition-colors text-center">
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

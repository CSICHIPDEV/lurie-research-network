'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string, options?: RequestInit) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('rh_token') : null;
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

export default function AdminSettingsPage() {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [emailEnabled, setEmailEnabled] = useState('false');
  const [emailFromAddress, setEmailFromAddress] = useState('');
  const [graphTenantId, setGraphTenantId] = useState('');
  const [graphClientId, setGraphClientId] = useState('');
  const [graphClientSecret, setGraphClientSecret] = useState('');
  const [hasClientSecret, setHasClientSecret] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (user?.role !== 'super_admin') { router.push('/admin'); return; }
    apiFetch('/admin/settings')
      .then((s) => {
        setEmailEnabled(s.emailEnabled || 'false');
        setEmailFromAddress(s.emailFromAddress || '');
        setGraphTenantId(s.graphTenantId || '');
        setGraphClientId(s.graphClientId || '');
        setGraphClientSecret(s.graphClientSecret || '');
        setHasClientSecret(s.hasClientSecret || false);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated, user, router]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const body: any = {
        emailEnabled,
        emailFromAddress,
        graphTenantId,
        graphClientId,
      };
      // Only send secret if changed
      if (graphClientSecret && graphClientSecret !== '••••••••') {
        body.graphClientSecret = graphClientSecret;
      }
      await apiFetch('/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
      setMessage('✅ Settings saved successfully!');
      if (graphClientSecret && graphClientSecret !== '••••••••') {
        setGraphClientSecret('••••••••');
        setHasClientSecret(true);
      }
    } catch {
      setMessage('❌ Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated || loading) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Email Settings</h1>
      <p className="text-sm text-gray-500 mb-8">
        Configure Microsoft Graph API for sending emails (password resets, publication notifications, etc.)
      </p>

      {message && (
        <div className={`text-sm p-3 rounded-lg mb-6 ${message.startsWith('✅') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {message}
        </div>
      )}

      <div className="space-y-6">
        {/* Enable/Disable */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Email Service</h3>
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-700">Status:</label>
            <select
              value={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="true">Enabled</option>
              <option value="false">Disabled</option>
            </select>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-medium text-gray-700 mb-1">From Address</label>
            <input
              type="email"
              value={emailFromAddress}
              onChange={(e) => setEmailFromAddress(e.target.value)}
              placeholder="noreply@lurieresearch.org"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Microsoft Graph API Configuration */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Microsoft Graph API</h3>
          <p className="text-xs text-gray-500 mb-4">
            Requires an Azure AD app registration with <code>Mail.Send</code> application permission.
            See{' '}
            <a href="https://learn.microsoft.com/en-us/graph/auth-register-app-v2" target="_blank" rel="noopener" className="text-primary-600 underline">
              Microsoft docs
            </a>{' '}
            for setup instructions.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Tenant ID (Directory ID)</label>
              <input
                type="text"
                value={graphTenantId}
                onChange={(e) => setGraphTenantId(e.target.value)}
                placeholder="00000000-0000-0000-0000-000000000000"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Client ID (Application ID)</label>
              <input
                type="text"
                value={graphClientId}
                onChange={(e) => setGraphClientId(e.target.value)}
                placeholder="00000000-0000-0000-0000-000000000000"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Client Secret {hasClientSecret && <span className="text-green-600">(saved)</span>}
              </label>
              <input
                type="password"
                value={graphClientSecret}
                onChange={(e) => setGraphClientSecret(e.target.value)}
                placeholder={hasClientSecret ? '•••••••• (leave blank to keep current)' : 'Enter client secret'}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}

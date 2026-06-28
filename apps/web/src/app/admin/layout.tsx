'use client';

import { AuthProvider, useAuth } from '@/lib/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

function AdminNav() {
  const { user, logout, isAuthenticated } = useAuth();
  const router = useRouter();

  // Redirect non-admin users away from admin
  useEffect(() => {
    if (isAuthenticated && user && user.role !== 'super_admin' && user.role !== 'research_admin' && user.role !== 'department_admin') {
      router.push('/portal');
    }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated) return null;

  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <nav className="bg-slate-900 text-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="font-bold text-lg flex items-center gap-2">
              <img src="/logo.svg" alt="LRN" className="w-7 h-7" />
              Lurie Research <span className="text-slate-400 text-sm font-normal">Admin</span>
            </Link>
            <div className="flex gap-4 text-sm">
              <Link href="/admin/researchers" className="hover:text-slate-300">Researchers</Link>
              <Link href="/admin/departments" className="hover:text-slate-300">Departments</Link>
              <Link href="/admin/publications" className="hover:text-slate-300">Publications</Link>
              <Link href="/admin/expertise-tags" className="hover:text-slate-300">Tags</Link>
              <Link href="/admin/approvals" className="hover:text-slate-300">Approvals</Link>
              <Link href="/admin/collaborations" className="hover:text-slate-300">Collaborations</Link>
              <Link href="/admin/procedures" className="hover:text-slate-300">Procedures</Link>
              <Link href="/admin/media" className="hover:text-slate-300">Media</Link>
              <Link href="/admin/import" className="hover:text-slate-300">Import</Link>
              {isSuperAdmin && <Link href="/admin/users" className="hover:text-slate-300">Users</Link>}
              {isSuperAdmin && <Link href="/admin/settings" className="hover:text-slate-300">Settings</Link>}
              {isSuperAdmin && <Link href="/admin/audit-logs" className="hover:text-slate-300">Audit Logs</Link>}
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/portal" className="text-slate-400 hover:text-white">Portal</Link>
            <Link href="/" className="text-slate-400 hover:text-white">View Site</Link>
            <button onClick={logout} className="text-slate-400 hover:text-white">Logout</button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-slate-50">
        <AdminNav />
        <main>{children}</main>
      </div>
    </AuthProvider>
  );
}

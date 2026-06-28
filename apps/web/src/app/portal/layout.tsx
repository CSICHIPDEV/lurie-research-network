'use client';

import { AuthProvider, useAuth } from '@/lib/auth';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';

function PortalNav() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const links = [
    { href: '/portal', label: 'Dashboard' },
    { href: '/portal/directory', label: 'Directory' },
    { href: '/portal/profile', label: 'My Profile' },
    { href: '/portal/publications', label: 'Publications' },
    { href: '/portal/projects', label: 'Projects' },
  ];

  return (
    <nav className="bg-white border-r border-slate-200 w-64 min-h-screen flex-shrink-0 hidden lg:flex lg:flex-col">
      <div className="p-6 flex-1">
        <Link href="/portal" className="flex items-center gap-3 mb-8">
          <img src="/logo.svg" alt="Lurie Research Network" className="w-9 h-9" />
          <div><span className="font-bold text-slate-900">Lurie Research Network</span><span className="block text-xs text-slate-500">Research Portal</span></div>
        </Link>
        <div className="space-y-1">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${pathname === link.href ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm">{user?.name?.[0] || '?'}</div>
          <div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-900 truncate">{user?.name || 'User'}</p><p className="text-xs text-slate-500 truncate">{user?.email}</p></div>
          <button onClick={logout} className="text-slate-400 hover:text-red-500" title="Sign out"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg></button>
        </div>
      </div>
    </nav>
  );
}

function MobileNav() {
  const { logout } = useAuth();
  return (
    <nav className="bg-white border-b border-slate-200 lg:hidden">
      <div className="flex items-center justify-between px-4 h-14">
        <Link href="/portal" className="flex items-center gap-2"><img src="/logo.svg" alt="LRN" className="w-7 h-7" /><span className="font-bold text-slate-900 text-sm">Lurie Research Network</span></Link>
        <div className="flex items-center gap-2">
          <Link href="/portal/directory" className="text-xs text-slate-600 hover:text-primary-600 px-2">Directory</Link>
          <Link href="/portal/profile" className="text-xs text-slate-600 hover:text-primary-600 px-2">Profile</Link>
          <button onClick={logout} className="text-xs text-slate-400 hover:text-red-500">Logout</button>
        </div>
      </div>
    </nav>
  );
}

function PortalContent({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!isAuthenticated) router.push('/admin/login'); }, [isAuthenticated, router]);
  if (!isAuthenticated) return null;
  return (
    <div className="flex min-h-screen bg-slate-50">
      <PortalNav />
      <div className="flex-1 flex flex-col min-w-0">
        <MobileNav />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider><PortalContent>{children}</PortalContent></AuthProvider>;
}

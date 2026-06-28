'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export function TopNavigation() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <nav className="bg-white text-slate-800 sticky top-0 z-50 border-b border-slate-200 shadow-sm">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px] gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
            <img src="/logo.svg" alt="Lurie Research Network" className="w-9 h-9" />
            <div className="hidden sm:block">
              <span className="font-bold text-lg tracking-tight text-slate-900">Lurie Research Network</span>
              <span className="block text-[11px] text-slate-500 -mt-0.5 leading-tight">
                Discover. Connect. Collaborate.
              </span>
            </div>
          </Link>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 max-w-lg hidden md:block">
            <div className="relative">
              <input
                type="text"
                placeholder="Search researchers, publications, topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 text-slate-800 placeholder-slate-400 rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 border border-slate-200"
              />
              <svg className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </form>

          {/* Nav Links */}
          <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/directory" className="hover:text-primary-600 transition-colors">Researchers</Link>
            <Link href="/publications" className="hover:text-primary-600 transition-colors">Publications</Link>
            <Link href="/departments" className="hover:text-primary-600 transition-colors">Departments</Link>
            <Link href="/procedures" className="hover:text-primary-600 transition-colors">Services</Link>
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Link href="/admin/login" className="text-sm text-slate-600 hover:text-primary-600 transition-colors px-3 py-1.5">
              Log In
            </Link>
            <Link href="/admin/login" className="text-sm bg-primary-600 hover:bg-primary-700 text-white font-semibold px-4 py-1.5 rounded-lg transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

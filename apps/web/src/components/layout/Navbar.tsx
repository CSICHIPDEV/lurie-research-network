'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export function Navbar() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <nav className="bg-primary-900 text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <img src="/logo.svg" alt="ResearchHub" className="w-9 h-9" />
            <div>
              <span className="font-bold text-lg tracking-tight">ResearchHub</span>
              <span className="hidden sm:block text-xs text-primary-300 -mt-0.5">
                Medical Research Portal
              </span>
            </div>
          </Link>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-6 hidden md:block">
            <div className="relative">
              <input
                type="text"
                placeholder="Search researchers, publications, expertise..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-primary-800 text-white placeholder-primary-300 rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 border border-primary-700"
              />
              <svg
                className="absolute left-3 top-2.5 h-4 w-4 text-primary-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </form>

          {/* Nav Links */}
          <div className="flex items-center gap-4 text-sm">
            <Link href="/directory" className="hover:text-primary-200 transition-colors">
              Directory
            </Link>
            <Link href="/departments" className="hover:text-primary-200 transition-colors">
              Departments
            </Link>
            <Link href="/publications" className="hover:text-primary-200 transition-colors">
              Publications
            </Link>
            <Link href="/procedures" className="hover:text-primary-200 transition-colors">
              Services
            </Link>
            <Link
              href="/admin"
              className="bg-primary-600 hover:bg-primary-500 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

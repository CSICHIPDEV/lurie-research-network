'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getResearchers, getDepartments, getPublications } from '@/lib/api';

export default function HomePage() {
  const [stats, setStats] = useState({ researchers: 0, publications: 0, departments: 0, tags: 0 });
  const [featuredResearchers, setFeaturedResearchers] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      getResearchers({ pageSize: '4' }),
      getDepartments(),
      getPublications({ pageSize: '1' }),
    ]).then(([res, deps, pubs]) => {
      setStats({
        researchers: res.total || 0,
        publications: pubs.total || 0,
        departments: deps.length || 0,
        tags: 30,
      });
      setFeaturedResearchers(res.data?.slice(0, 4) || []);
    }).catch(() => {});
  }, []);
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-brand-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-6">
              <img src="/logo.svg" alt="Lurie Research Network" className="w-14 h-14" />
              <div>
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                  Lurie Research Network
                </h1>
                <p className="text-primary-200 text-lg">Discover. Connect. Collaborate.</p>
              </div>
            </div>
            <p className="text-lg text-primary-100 mb-8 leading-relaxed">
              Connecting researchers, clinicians, and scientists. Discover expertise,
              explore groundbreaking publications, and accelerate discovery through
              intelligent networking and collaboration.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/directory" className="btn-primary bg-white !text-primary-800 hover:!bg-primary-50">
                Find Researchers
              </Link>
              <Link href="/departments" className="border border-primary-300 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors">
                Explore Departments
              </Link>
              <Link href="/publications" className="border border-primary-300 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors">
                View Publications
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Researchers', value: stats.researchers },
            { label: 'Publications', value: stats.publications },
            { label: 'Departments', value: stats.departments },
            { label: 'Expertise Areas', value: stats.tags },
          ].map((stat) => (
            <div key={stat.label} className="card text-center">
              <div className="text-2xl font-bold text-primary-700">{stat.value}</div>
              <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
          Advancing Medical Research Together
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: 'Clinical & Research Profiles',
              description:
                'Comprehensive profiles for physicians, scientists, and research staff with credentials, clinical specialties, research interests, and publication histories.',
              icon: (
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5" />
                </svg>
              ),
            },
            {
              title: 'Medical Publications',
              description:
                'Searchable library of peer-reviewed research across cardiology, oncology, genomics, pediatrics, radiology, and more. PubMed integration for easy import.',
              icon: (
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
              ),
            },
            {
              title: 'Research Collaboration',
              description:
                'Connect with principal investigators, clinical trial teams, and research departments. Submit collaboration requests for multi-center studies and grant proposals.',
              icon: (
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
                </svg>
              ),
            },
          ].map((feature) => (
            <div key={feature.title} className="card hover:shadow-md transition-shadow">
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900">{feature.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Researchers */}
      {featuredResearchers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Featured Researchers</h2>
            <Link href="/directory" className="text-sm text-primary-600 hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredResearchers.map((r: any) => (
              <Link
                key={r.id}
                href={`/directory/${r.id}`}
                className="card hover:shadow-md transition-shadow text-center group"
              >
                <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-2xl mx-auto mb-3">
                  {r.firstName[0]}{r.lastName[0]}
                </div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                  {r.firstName} {r.lastName}
                </h3>
                {r.credentials && <p className="text-xs text-gray-500">{r.credentials}</p>}
                {r.title && <p className="text-xs text-gray-600 mt-1 line-clamp-1">{r.title}</p>}
                {r.department && (
                  <p className="text-xs text-primary-600 mt-1">{r.department.name}</p>
                )}
                <div className="flex flex-wrap justify-center gap-1 mt-3">
                  {r.expertiseTags?.slice(0, 3).map((t: any) => (
                    <span key={t.id} className="tag-pill text-xs">{t.name}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="bg-primary-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Ready to Explore ResearchHub?
          </h2>
          <p className="text-gray-600 mb-8 max-w-xl mx-auto">
            Browse our researcher directory to find experts, publications, and collaboration
            opportunities in your field.
          </p>
          <Link href="/directory" className="btn-primary">
            View Researcher Directory
          </Link>
        </div>
      </section>
    </div>
  );
}

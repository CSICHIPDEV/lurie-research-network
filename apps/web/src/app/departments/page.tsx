'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getDepartments } from '@/lib/api';

interface Department {
  id: string;
  name: string;
  description?: string;
  _count: {
    researcherProfiles: number;
    publications: number;
    projects: number;
  };
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDepartments()
      .then(setDepartments)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Departments</h1>
        <p className="text-gray-600 mt-2">
          Explore research departments, their teams, publications, and active projects.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading departments...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <Link
              key={dept.id}
              href={`/departments/${dept.id}`}
              className="card hover:shadow-md transition-shadow group"
            >
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                {dept.name}
              </h3>
              {dept.description && (
                <p className="text-sm text-gray-600 mt-2 line-clamp-2">{dept.description}</p>
              )}
              <div className="flex gap-4 mt-4 pt-3 border-t border-gray-100 text-xs text-gray-500">
                <span>{dept._count.researcherProfiles} researchers</span>
                <span>{dept._count.publications} publications</span>
                <span>{dept._count.projects} projects</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

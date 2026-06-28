const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function getPhotoUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  if (photoUrl.startsWith('http')) return photoUrl;
  return `${API_BASE}${photoUrl}`;
}

export async function apiFetch<T = any>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${API_BASE}/api${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

// Researchers
export async function getResearchers(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  return apiFetch(`/researchers${qs}`);
}

export async function getResearcher(id: string) {
  return apiFetch(`/researchers/${id}`);
}

// Departments
export async function getDepartments() {
  return apiFetch('/departments');
}

export async function getDepartment(id: string) {
  return apiFetch(`/departments/${id}`);
}

// Publications
export async function getPublications(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  return apiFetch(`/publications${qs}`);
}

export async function getPublication(id: string) {
  return apiFetch(`/publications/${id}`);
}

// Expertise Tags
export async function getExpertiseTags() {
  return apiFetch('/expertise-tags');
}

// Search
export async function search(query: string, type?: string) {
  const params = new URLSearchParams({ q: query });
  if (type) params.set('type', type);
  return apiFetch(`/search?${params.toString()}`);
}

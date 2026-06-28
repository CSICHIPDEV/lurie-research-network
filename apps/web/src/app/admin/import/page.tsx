'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';

export const dynamic = 'force-dynamic';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function apiFetch(path: string, options?: RequestInit) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('rh_token') : null;
  return fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers },
  }).then((r) => { if (!r.ok) throw new Error(`API error: ${r.status}`); return r.json(); });
}

export default function AdminImportPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'pubmed' | 'orcid'>('pubmed');

  // PubMed state
  const [pubmedQuery, setPubmedQuery] = useState('');
  const [pubmedResults, setPubmedResults] = useState<any[]>([]);
  const [pubmedTotal, setPubmedTotal] = useState(0);
  const [pubmedLoading, setPubmedLoading] = useState(false);
  const [pubmedSelected, setPubmedSelected] = useState<Set<number>>(new Set());
  const [pubmedResearcherId, setPubmedResearcherId] = useState('');
  const [pubmedDeptId, setPubmedDeptId] = useState('');
  const [researchers, setResearchers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState('');

  // ORCID state
  const [orcidId, setOrcidId] = useState('');
  const [orcidData, setOrcidData] = useState<any>(null);
  const [orcidLoading, setOrcidLoading] = useState(false);
  const [orcidResearcherId, setOrcidResearcherId] = useState('');

  // Institution Auto-Assign state
  const [institutions, setInstitutions] = useState<string[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState('');
  const [instFilteredResearchers, setInstFilteredResearchers] = useState<any[]>([]);
  const [instFilterLoading, setInstFilterLoading] = useState(false);
  const [instAssigning, setInstAssigning] = useState(false);
  const [instAssignResult, setInstAssignResult] = useState<any>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      apiFetch('/admin/researchers?pageSize=100'),
      apiFetch('/admin/departments'),
      apiFetch('/admin/import/institutions'),
    ]).then(([r, d, inst]) => {
      setResearchers(r.data);
      setDepartments(d);
      setInstitutions(inst.institutions || []);
    }).catch(() => {});
  }, [isAuthenticated]);

  if (!isAuthenticated) { router.push('/admin/login'); return null; }

  const handlePubmedSearch = async () => {
    if (!pubmedQuery.trim()) return;
    setPubmedLoading(true);
    setPubmedSelected(new Set());
    try {
      const res = await apiFetch(`/admin/import/pubmed/search?q=${encodeURIComponent(pubmedQuery)}&max=20`);
      setPubmedResults(res.articles || []);
      setPubmedTotal(res.total || 0);
    } catch { setPubmedResults([]); }
    finally { setPubmedLoading(false); }
  };

  const toggleSelect = (idx: number) => {
    const next = new Set(pubmedSelected);
    if (next.has(idx)) next.delete(idx); else next.add(idx);
    setPubmedSelected(next);
  };

  const handleImport = async () => {
    const selected = pubmedResults.filter((_, i) => pubmedSelected.has(i));
    if (selected.length === 0) return;
    setImporting(true);
    setImportResult('');
    try {
      const res = await apiFetch('/admin/import/pubmed/import', {
        method: 'POST',
        body: JSON.stringify({
          articles: selected,
          researcherId: pubmedResearcherId || null,
          departmentId: pubmedDeptId || null,
        }),
      });
      setImportResult(`✅ Imported ${res.imported} publications!`);
      setPubmedSelected(new Set());
    } catch { setImportResult('❌ Import failed'); }
    finally { setImporting(false); }
  };

  const handleOrcidFetch = async () => {
    if (!orcidId.trim()) return;
    setOrcidLoading(true);
    setOrcidData(null);
    try {
      const res = await apiFetch(`/admin/import/orcid/${encodeURIComponent(orcidId.trim())}`);
      setOrcidData(res);
    } catch { setOrcidData({ error: 'Failed to fetch ORCID profile' }); }
    finally { setOrcidLoading(false); }
  };

  const handleOrcidImport = async () => {
    if (!orcidData?.works?.length) return;
    setImporting(true);
    setImportResult('');
    try {
      const res = await apiFetch('/admin/import/pubmed/import', {
        method: 'POST',
        body: JSON.stringify({
          articles: orcidData.works,
          researcherId: orcidResearcherId || null,
        }),
      });
      setImportResult(`✅ Imported ${res.imported} publications from ORCID!`);
    } catch { setImportResult('❌ Import failed'); }
    finally { setImporting(false); }
  };

  const handleCreateResearcherFromOrcid = async () => {
    if (!orcidData) return;
    setImporting(true);
    setImportResult('');
    try {
      const res = await apiFetch('/admin/import/orcid/create-researcher', {
        method: 'POST',
        body: JSON.stringify({
          orcid: orcidId.trim(),
          firstName: orcidData.firstName,
          lastName: orcidData.lastName,
        }),
      });
      if (res.created) {
        setImportResult(`✅ Created researcher: ${res.researcher.firstName} ${res.researcher.lastName}`);
        // Refresh researchers list
        const r = await apiFetch('/admin/researchers?pageSize=100');
        setResearchers(r.data);
        setOrcidResearcherId(res.researcher.id);
      } else {
        setImportResult('ℹ️ Researcher already exists with this ORCID');
        setOrcidResearcherId(res.researcher.id);
      }
    } catch { setImportResult('❌ Failed to create researcher'); }
    finally { setImporting(false); }
  };

  // ── Institution Auto-Assign handlers ────────────────────────────
  const handleInstFilter = async () => {
    if (!selectedInstitution) return;
    setInstFilterLoading(true);
    setInstAssignResult(null);
    try {
      const res = await apiFetch(`/admin/researchers?pageSize=200&institution=${encodeURIComponent(selectedInstitution)}`);
      setInstFilteredResearchers(res.data || []);
    } catch { setInstFilteredResearchers([]); }
    finally { setInstFilterLoading(false); }
  };

  const handleAutoAssign = async () => {
    if (!selectedInstitution) return;
    setInstAssigning(true);
    setInstAssignResult(null);
    try {
      const res = await apiFetch('/admin/import/auto-assign', {
        method: 'POST',
        body: JSON.stringify({ institution: selectedInstitution }),
      });
      setInstAssignResult(res);
      const r = await apiFetch('/admin/researchers?pageSize=100');
      setResearchers(r.data);
    } catch { setInstAssignResult({ error: 'Auto-assign failed' }); }
    finally { setInstAssigning(false); }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Import Publications</h1>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button onClick={() => setActiveTab('pubmed')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${activeTab === 'pubmed' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>PubMed Search</button>
        <button onClick={() => setActiveTab('orcid')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${activeTab === 'orcid' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>ORCID Import</button>
      </div>

      {importResult && <div className={`text-sm p-3 rounded-lg mb-4 ${importResult.startsWith('✅') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{importResult}</div>}

      {/* PubMed Tab */}
      {activeTab === 'pubmed' && (
        <div>
          <div className="card mb-6">
            <div className="flex gap-3">
              <input type="text" value={pubmedQuery} onChange={(e) => setPubmedQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePubmedSearch()}
                placeholder="Search PubMed (e.g., machine learning cancer imaging)..."
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              <button onClick={handlePubmedSearch} disabled={pubmedLoading} className="btn-primary text-sm disabled:opacity-50">
                {pubmedLoading ? 'Searching...' : 'Search'}
              </button>
            </div>
            {pubmedTotal > 0 && <p className="text-xs text-gray-500 mt-2">{pubmedTotal} results on PubMed. Showing top {pubmedResults.length}.</p>}
          </div>

          {pubmedResults.length > 0 && (
            <>
              <div className="card mb-4 flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Assign to Researcher</label>
                  <select value={pubmedResearcherId} onChange={(e) => setPubmedResearcherId(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">None</option>
                    {researchers.map((r: any) => (<option key={r.id} value={r.id}>{r.firstName} {r.lastName}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Department</label>
                  <select value={pubmedDeptId} onChange={(e) => setPubmedDeptId(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">None</option>
                    {departments.map((d: any) => (<option key={d.id} value={d.id}>{d.name}</option>))}
                  </select>
                </div>
                <button onClick={handleImport} disabled={importing || pubmedSelected.size === 0}
                  className="btn-primary text-sm disabled:opacity-50">
                  {importing ? 'Importing...' : `Import Selected (${pubmedSelected.size})`}
                </button>
              </div>

              <div className="space-y-3">
                {pubmedResults.map((article, i) => (
                  <div key={i} className={`card cursor-pointer transition-colors ${pubmedSelected.has(i) ? 'ring-2 ring-primary-500 bg-primary-50' : ''}`}
                    onClick={() => toggleSelect(i)}>
                    <div className="flex items-start gap-3">
                      <input type="checkbox" checked={pubmedSelected.has(i)} onChange={() => toggleSelect(i)}
                        className="mt-1 rounded border-gray-300 text-primary-600" />
                      <div className="min-w-0">
                        <h3 className="font-medium text-gray-900 text-sm">{article.title}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">{article.authors}</p>
                        <div className="flex gap-3 mt-1 text-xs text-gray-400">
                          {article.journal && <span>{article.journal}</span>}
                          {article.pubDate && <span>{article.pubDate}</span>}
                          {article.pubmedId && <span>PMID: {article.pubmedId}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ORCID Tab */}
      {activeTab === 'orcid' && (
        <div>
          <div className="card mb-6">
            <div className="flex gap-3">
              <input type="text" value={orcidId} onChange={(e) => setOrcidId(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleOrcidFetch()}
                placeholder="Enter ORCID (e.g., 0000-0001-2345-6789)..."
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono" />
              <button onClick={handleOrcidFetch} disabled={orcidLoading} className="btn-primary text-sm disabled:opacity-50">
                {orcidLoading ? 'Fetching...' : 'Fetch Profile'}
              </button>
            </div>
          </div>

          {orcidData?.error && <div className="text-red-600 text-sm">{orcidData.error}</div>}

          {orcidData && !orcidData.error && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-2">ORCID Profile</h3>
                <p className="text-sm">{orcidData.firstName} {orcidData.lastName}</p>
                {orcidData.bio && <p className="text-sm text-gray-600 mt-1">{orcidData.bio}</p>}
                <p className="text-xs text-gray-500 mt-2">{orcidData.worksCount} works found</p>

                {/* Create Researcher if not exists */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-xs text-gray-500 mb-2">If this researcher doesn&apos;t exist in the system yet, create them first:</p>
                  <button onClick={handleCreateResearcherFromOrcid} disabled={importing}
                    className="btn-secondary text-sm disabled:opacity-50">
                    {importing ? 'Creating...' : `Create "${orcidData.firstName} ${orcidData.lastName}" as Researcher`}
                  </button>
                </div>
              </div>

              {orcidData.works?.length > 0 && (
                <>
                  <div className="card flex gap-4 items-end">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Assign to Researcher</label>
                      <select value={orcidResearcherId} onChange={(e) => setOrcidResearcherId(e.target.value)}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                        <option value="">None</option>
                        {researchers.map((r: any) => (<option key={r.id} value={r.id}>{r.firstName} {r.lastName}</option>))}
                      </select>
                    </div>
                    <button onClick={handleOrcidImport} disabled={importing} className="btn-primary text-sm disabled:opacity-50">
                      {importing ? 'Importing...' : `Import All (${orcidData.works.length})`}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {orcidData.works.map((w: any, i: number) => (
                      <div key={i} className="card">
                        <h4 className="font-medium text-gray-900 text-sm">{w.title}</h4>
                        <div className="flex gap-3 mt-1 text-xs text-gray-400">
                          {w.journal && <span>{w.journal}</span>}
                          {w.pubDate && <span>{w.pubDate}</span>}
                          {w.doi && <span>DOI: {w.doi}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Institution Auto-Assign Section ──────────────────────── */}
      <div className="mt-10 pt-8 border-t-2 border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Auto-Assign Researchers by Institution</h2>
        <p className="text-sm text-gray-500 mb-6">Select an institution to find researchers and auto-assign them to matching departments based on smart keyword matching.</p>

        <div className="card mb-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[300px]">
              <label className="block text-xs font-medium text-gray-700 mb-1">Select Institution</label>
              <select
                value={selectedInstitution}
                onChange={(e) => { setSelectedInstitution(e.target.value); setInstFilteredResearchers([]); setInstAssignResult(null); }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">-- Choose an institution --</option>
                {institutions.map((inst) => (
                  <option key={inst} value={inst}>{inst}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleInstFilter}
              disabled={!selectedInstitution || instFilterLoading}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              {instFilterLoading ? 'Searching...' : 'Find Researchers'}
            </button>
            <button
              onClick={handleAutoAssign}
              disabled={!selectedInstitution || instAssigning}
              className="btn-primary text-sm disabled:opacity-50"
            >
              {instAssigning ? 'Assigning...' : 'Auto-Assign Departments'}
            </button>
          </div>
        </div>

        {/* Filter Results */}
        {instFilteredResearchers.length > 0 && (
          <div className="card mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">
              {instFilteredResearchers.length} researcher{instFilteredResearchers.length !== 1 ? 's' : ''} found at &ldquo;{selectedInstitution}&rdquo;
            </h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {instFilteredResearchers.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{r.firstName} {r.lastName}</span>
                    <span className="text-xs text-gray-500 ml-2">{r.institution}</span>
                  </div>
                  <span className="tag-pill text-xs">{r.department?.name || 'No Department'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Auto-Assign Results */}
        {instAssignResult && !instAssignResult.error && (
          <div className={`card ${instAssignResult.assigned > 0 ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
            <h3 className="font-semibold text-gray-900 mb-2">
              {instAssignResult.assigned > 0
                ? `✅ Auto-assigned ${instAssignResult.assigned} of ${instAssignResult.matched} researchers`
                : `ℹ️ Matched ${instAssignResult.matched} researchers — all already assigned`}
            </h3>
            {instAssignResult.researchers?.length > 0 && (
              <div className="space-y-2 max-h-80 overflow-y-auto mt-3">
                {instAssignResult.researchers.map((r: any) => (
                  <div key={r.id} className={`py-2 px-3 rounded-lg text-sm ${r.skipped ? 'bg-gray-100' : 'bg-green-100'}`}>
                    <span className="font-medium">{r.name}</span>
                    <span className="text-gray-500 ml-2">— {r.institution}</span>
                    <div className="text-xs mt-0.5">
                      {r.skipped ? (
                        <span className="text-gray-500">Department unchanged: {r.newDepartment}</span>
                      ) : (
                        <span className="text-green-700">
                          {r.previousDepartment} → <strong>{r.newDepartment}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {instAssignResult?.error && (
          <div className="text-red-600 text-sm p-3 bg-red-50 rounded-lg">{instAssignResult.error}</div>
        )}
      </div>
    </div>
  );
}

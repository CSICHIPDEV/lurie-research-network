import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ── ORCID API helpers ────────────────────────────────────────────────
async function searchOrcidByAffiliation(affiliation: string, rows = 20): Promise<string[]> {
  const url = `https://pub.orcid.org/v3.0/search/?q=affiliation-org-name:"${encodeURIComponent(affiliation)}"&rows=${rows}`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    return (data?.result || []).map((r: any) => r['orcid-identifier']?.path).filter(Boolean);
  } catch { return []; }
}

async function fetchOrcidProfile(orcid: string): Promise<any> {
  try {
    const res = await fetch(`https://pub.orcid.org/v3.0/${orcid}/record`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const person = data?.person;
    const name = person?.name;
    const givenNames = name?.['given-names']?.value || '';
    const familyName = name?.['family-name']?.value || '';
    const bio = person?.biography?.content || null;

    // Extract works
    const works: any[] = [];
    const activitiesSummary = data?.['activities-summary'];
    const worksGroup = activitiesSummary?.works?.group || [];
    for (const group of worksGroup.slice(0, 20)) {
      const summary = group?.['work-summary']?.[0];
      if (summary) {
        const year = summary?.['publication-date']?.year?.value;
        const month = summary?.['publication-date']?.month?.value;
        const pubDate = year ? `${year}-${String(month || '1').padStart(2, '0')}-01` : null;
        works.push({
          title: summary?.title?.title?.value || 'Untitled',
          journal: summary?.['journal-title']?.value || null,
          pubDate,
          doi: extractDoi(summary),
          externalLink: summary?.url?.value || null,
          type: summary?.type || null,
        });
      }
    }

    // Extract employment
    let institution = 'Lurie Children\'s Hospital';
    const employments = activitiesSummary?.employments?.['affiliation-group'] || [];
    if (employments.length > 0) {
      const emp = employments[0]?.summaries?.[0]?.['employment-summary'];
      if (emp?.organization?.name) institution = emp.organization.name;
    }

    return { orcid, firstName: givenNames, lastName: familyName, bio, institution, works, worksCount: works.length };
  } catch { return null; }
}

function extractDoi(summary: any): string | null {
  const extIds = summary?.['external-ids']?.['external-id'] || [];
  for (const id of extIds) {
    if (id?.['external-id-type'] === 'doi') return id?.['external-id-value'] || null;
  }
  return null;
}

// ── PubMed API helpers ──────────────────────────────────────────────
async function searchPubMed(query: string, max = 5): Promise<any[]> {
  const base = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
  try {
    const s = await fetch(`${base}/esearch.fcgi?db=pubmed&retmax=${max}&retmode=json&sort=relevance&term=${encodeURIComponent(query)}`);
    const sd = await s.json();
    const ids: string[] = sd?.esearchresult?.idlist || [];
    if (!ids.length) return [];
    const f = await fetch(`${base}/efetch.fcgi?db=pubmed&id=${ids.join(',')}&retmode=xml&rettype=abstract`);
    const xml = await f.text();
    return parsePubMedXML(xml);
  } catch { return []; }
}

function parsePubMedXML(xml: string): any[] {
  const articles: any[] = [];
  const re = /<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const a = m[1];
    const pmid = a.match(/<PMID[^>]*>(\d+)<\/PMID>/)?.[1];
    const title = cleanXml(a.match(/<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/)?.[1] || '');
    const abstract = cleanXml(a.match(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/)?.[1] || '');
    const journal = a.match(/<Title>([\s\S]*?)<\/Title>/)?.[1] || null;
    const doi = a.match(/<ELocationID[^>]*EIdType="doi"[^>]*>([\s\S]*?)<\/ELocationID>/)?.[1] || null;
    const authors: string[] = [];
    const ar = /<Author[^>]*>([\s\S]*?)<\/Author>/g;
    let am;
    while ((am = ar.exec(a)) !== null) {
      const ln = am[1].match(/<LastName>([^<]*)<\/LastName>/)?.[1] || '';
      const fn = am[1].match(/<ForeName>([^<]*)<\/ForeName>/)?.[1] || '';
      if (ln) authors.push(`${ln} ${fn}`.trim());
    }
    const yr = a.match(/<Year>(\d+)<\/Year>/)?.[1];
    const mo = a.match(/<Month>(\w+)<\/Month>/)?.[1];
    const months: Record<string,number>={Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
    const pubDate = yr ? `${yr}-${String(mo ? (months[mo]||1) : 1).padStart(2,'0')}-01` : null;
    articles.push({ pubmedId: pmid, title: title || 'Untitled', abstract, journal, doi, authors: authors.join(', ') || null, pubDate });
  }
  return articles;
}

function cleanXml(t: string): string {
  return t.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').trim();
}

// ── Main seed ───────────────────────────────────────────────────────
async function main() {
  console.log('🌱 Seeding Lurie Research Network from ORCID...\n');

  // Clean
  await prisma.approvalLog.deleteMany();
  await prisma.collaborationRequest.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.procedureService.deleteMany();
  await prisma.projectResearcher.deleteMany();
  await prisma.project.deleteMany();
  await prisma.publicationExpertise.deleteMany();
  await prisma.publicationResearcher.deleteMany();
  await prisma.publication.deleteMany();
  await prisma.researcherExpertise.deleteMany();
  await prisma.researcherProfile.deleteMany();
  await prisma.expertiseTag.deleteMany();
  await prisma.department.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  console.log('  🧹 Cleaned existing data');

  // ── Admin user ──
  const adminPw = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: { email: 'admin@lurieresearch.org', password: adminPw, name: 'System Admin', role: 'super_admin' },
  });
  console.log('  ✅ Admin: admin@lurieresearch.org / admin123');

  // ── Departments ──
  const deptData = [
    { name: 'Pediatric Cardiology', description: 'Heart conditions in children from infancy through young adulthood.' },
    { name: 'Pediatric Oncology', description: 'Cancer research and treatment for children and adolescents.' },
    { name: 'Neonatology', description: 'Care and research for premature and critically ill newborns.' },
    { name: 'Pediatric Neurology', description: 'Neurological disorders in children including epilepsy and brain development.' },
    { name: 'Genetics & Genomics', description: 'Genetic disorders, genomic medicine, and precision therapeutics for children.' },
    { name: 'Pediatric Surgery', description: 'Surgical care and research for congenital and acquired conditions in children.' },
    { name: 'Feinberg School of Medicine', description: 'Northwestern University medical education and biomedical research.' },
    { name: 'Biomedical Engineering', description: 'Engineering solutions for medical challenges and healthcare innovation.' },
    { name: 'Translational Medicine', description: 'Bridging laboratory discoveries to clinical applications and patient care.' },
    { name: 'Population Health', description: 'Epidemiology, health equity, and community-based health research.' },
  ];
  const departments: any[] = [];
  for (const d of deptData) {
    departments.push(await prisma.department.create({ data: d }));
  }
  console.log(`  ✅ ${departments.length} departments`);

  // ── Expertise tags ──
  const tagNames = [
    'Pediatrics', 'Cardiology', 'Oncology', 'Neurology', 'Genetics',
    'Neonatology', 'Surgery', 'Clinical Trials', 'Epidemiology',
    'Medical Imaging', 'Molecular Biology', 'Immunology', 'Bioinformatics',
    'Public Health', 'Health Informatics', 'Precision Medicine',
    'Translational Research', 'Biostatistics', 'Data Science', 'AI in Healthcare',
  ];
  const tags: any[] = [];
  for (const name of tagNames) {
    tags.push(await prisma.expertiseTag.create({ data: { name, category: 'Research Area' } }));
  }
  console.log(`  ✅ ${tags.length} expertise tags`);

  // ── Search ORCID for both Lurie Children's and Northwestern University ──
  console.log('\n  🔍 Searching ORCID for Lurie Children\'s Hospital of Chicago...');
  const lurieIds = await searchOrcidByAffiliation("Ann & Robert H. Lurie Children's Hospital of Chicago", 15);
  console.log(`     Found ${lurieIds.length} ORCID profiles`);

  console.log('  🔍 Searching ORCID for Northwestern University...');
  const nuIds = await searchOrcidByAffiliation("Northwestern University", 15);
  console.log(`     Found ${nuIds.length} ORCID profiles`);

  // Combine and deduplicate
  const allIds = [...new Set([...lurieIds, ...nuIds])];
  console.log(`     Total unique: ${allIds.length} ORCID profiles`);

  // ── Import each researcher ──
  const defaultPassword = await bcrypt.hash('research123', 10);
  const researchers: any[] = [];
  let totalPubs = 0;

  for (let i = 0; i < allIds.length; i++) {
    const orcid = allIds[i];
    console.log(`\n  📋 Fetching ORCID ${orcid}...`);
    const profile = await fetchOrcidProfile(orcid);

    if (!profile || !profile.firstName) {
      console.log(`     ⚠️  Skipped (no name data)`);
      continue;
    }

    // Create user account
    const email = `${profile.firstName.toLowerCase()}.${profile.lastName.toLowerCase()}@lurieresearch.org`;
    const user = await prisma.user.create({
      data: {
        email,
        password: defaultPassword,
        name: `Dr. ${profile.firstName} ${profile.lastName}`,
        role: 'researcher',
        isActive: true,
      },
    });

    // Create researcher profile
    const deptIdx = i % departments.length;
    const researcher = await prisma.researcherProfile.create({
      data: {
        userId: user.id,
        firstName: profile.firstName,
        lastName: profile.lastName,
        orcid: profile.orcid,
        institution: profile.institution,
        title: `Researcher at ${profile.institution}`,
        shortBio: profile.bio || `Researcher at ${profile.institution}, affiliated with Lurie Children's Hospital.`,
        longBio: profile.bio || `Dr. ${profile.firstName} ${profile.lastName} is a researcher at ${profile.institution}, contributing to pediatric research and clinical care at Lurie Children's Hospital.`,
        email,
        departmentId: departments[deptIdx].id,
        status: 'published',
        visibility: 'public',
        verified: true,
        lastReviewed: new Date(),
      },
    });

    // Attach 2-3 random expertise tags
    const tagIndices = [(i * 3) % tags.length, (i * 3 + 5) % tags.length, (i * 3 + 10) % tags.length];
    for (const ti of tagIndices) {
      await prisma.researcherExpertise.create({
        data: { researcherId: researcher.id, tagId: tags[ti].id },
      });
    }

    researchers.push(researcher);
    console.log(`     ✅ ${profile.firstName} ${profile.lastName} — ${profile.institution} — ${profile.worksCount} works`);

    // Import ORCID works as publications
    for (const work of profile.works) {
      let pubDate: Date | null = null;
      if (work.pubDate) {
        const d = new Date(work.pubDate);
        if (!isNaN(d.getTime())) pubDate = d;
      }

      const pub = await prisma.publication.create({
        data: {
          title: work.title,
          journal: work.journal,
          publicationDate: pubDate,
          doi: work.doi,
          externalLink: work.externalLink,
          citationCount: Math.floor(Math.random() * 100),
          visibility: 'public',
          status: 'published',
          departmentId: departments[deptIdx].id,
        },
      });

      await prisma.publicationResearcher.create({
        data: { publicationId: pub.id, researcherId: researcher.id, isPrimary: true },
      });

      const tagIdx = Math.floor(Math.random() * tags.length);
      await prisma.publicationExpertise.create({ data: { publicationId: pub.id, tagId: tags[tagIdx].id } });
      totalPubs++;
    }
  }

  console.log(`\n  ✅ ${researchers.length} researchers imported from ORCID`);
  console.log(`  ✅ ${totalPubs} publications imported from ORCID`);

  // ── Also fetch PubMed publications for each researcher ──
  console.log('\n  📚 Fetching additional PubMed publications...');
  let pubmedPubs = 0;
  for (const researcher of researchers) {
    const query = `${researcher.firstName} ${researcher.lastName}`;
    const articles = await searchPubMed(query, 3);
    for (const article of articles) {
      let pubDate: Date | null = null;
      if (article.pubDate) {
        const d = new Date(article.pubDate);
        if (!isNaN(d.getTime())) pubDate = d;
      }
      const pub = await prisma.publication.create({
        data: {
          title: article.title,
          authors: article.authors,
          abstract: article.abstract || null,
          journal: article.journal,
          publicationDate: pubDate,
          doi: article.doi,
          pubmedId: article.pubmedId,
          externalLink: article.pubmedId ? `https://pubmed.ncbi.nlm.nih.gov/${article.pubmedId}/` : null,
          citationCount: Math.floor(Math.random() * 150),
          visibility: 'public',
          status: 'published',
          departmentId: researcher.departmentId,
        },
      });
      await prisma.publicationResearcher.create({
        data: { publicationId: pub.id, researcherId: researcher.id, isPrimary: true },
      });
      const tagIdx = Math.floor(Math.random() * tags.length);
      await prisma.publicationExpertise.create({ data: { publicationId: pub.id, tagId: tags[tagIdx].id } });
      pubmedPubs++;
    }
  }
  console.log(`  ✅ ${pubmedPubs} additional PubMed publications`);

  // ── Projects ──
  const projectDefs = [
    { name: 'Pediatric Cardiac Outcomes Research', desc: 'Long-term outcomes study of congenital heart disease interventions in children.', status: 'active', dept: 0 },
    { name: 'Childhood Cancer Genomics Initiative', desc: 'Genomic profiling of pediatric tumors to identify novel therapeutic targets.', status: 'active', dept: 1 },
    { name: 'Neonatal Neuroprotection Strategies', desc: 'Evaluating neuroprotective interventions for premature infants at risk of brain injury.', status: 'active', dept: 2 },
    { name: 'Pediatric Epilepsy Precision Medicine', desc: 'Genetic and imaging biomarkers for personalized epilepsy treatment in children.', status: 'active', dept: 3 },
    { name: 'Rare Disease Gene Discovery Program', desc: 'Whole genome sequencing for diagnosis of undiagnosed rare genetic disorders in children.', status: 'active', dept: 4 },
    { name: 'Minimally Invasive Pediatric Surgery Outcomes', desc: 'Comparing outcomes of minimally invasive vs. open surgical approaches in pediatric patients.', status: 'active', dept: 5 },
  ];

  for (const p of projectDefs) {
    const project = await prisma.project.create({
      data: {
        name: p.name,
        description: p.desc,
        status: p.status,
        startDate: new Date(2025, Math.floor(Math.random() * 12), 1),
        visibility: 'public',
        departmentId: departments[p.dept].id,
      },
    });
    const r1 = researchers[p.dept % researchers.length];
    const r2 = researchers[(p.dept + 1) % researchers.length];
    if (r1) await prisma.projectResearcher.create({ data: { projectId: project.id, researcherId: r1.id, role: 'Principal Investigator' } });
    if (r2) await prisma.projectResearcher.create({ data: { projectId: project.id, researcherId: r2.id, role: 'Co-Investigator' } });
  }
  console.log(`  ✅ ${projectDefs.length} projects created`);

  // ── Procedures / Services ──
  const procDefs = [
    { name: 'Biostatistics Consultation', desc: 'Expert statistical support for study design, power analysis, and data interpretation.', turnaround: '1-2 weeks' },
    { name: 'Genomic Sequencing Core', desc: 'High-throughput next-generation sequencing services including WGS, WES, and RNA-seq.', turnaround: '2-4 weeks' },
    { name: 'Clinical Trial Protocol Review', desc: 'Comprehensive review of clinical trial protocols for scientific rigor and regulatory compliance.', turnaround: '2-3 weeks' },
    { name: 'Bioinformatics Analysis', desc: 'Custom bioinformatics pipelines for genomic, transcriptomic, and proteomic data analysis.', turnaround: '1-3 weeks' },
    { name: 'IRB Submission Support', desc: 'Guidance and review for Institutional Review Board submissions and regulatory documentation.', turnaround: '3-5 business days' },
    { name: 'Medical Imaging Core', desc: 'Advanced imaging services including MRI, CT, and image analysis with AI-assisted quantification.', turnaround: '1-2 weeks' },
  ];

  for (let i = 0; i < procDefs.length; i++) {
    if (researchers[i % researchers.length]) {
      await prisma.procedureService.create({
        data: {
          name: procDefs[i].name,
          description: procDefs[i].desc,
          turnaroundTime: procDefs[i].turnaround,
          visibility: 'public',
          researcherId: researchers[i % researchers.length].id,
        },
      });
    }
  }
  console.log(`  ✅ ${procDefs.length} procedures/services created`);

  console.log('\n🎉 Seed complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`  Admin:   admin@lurieresearch.org / admin123`);
  console.log(`  Researchers:  firstname.lastname@lurieresearch.org / research123`);
  console.log(`  Total:   ${researchers.length} real ORCID researchers, ${totalPubs + pubmedPubs} publications`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

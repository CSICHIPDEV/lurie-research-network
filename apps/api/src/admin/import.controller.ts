import { Controller, Get, Post, Body, Query, Param, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/import')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class ImportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('pubmed/search')
  async searchPubMed(@Query('q') query: string, @Query('max') max?: string) {
    if (!query || query.trim().length < 2) {
      return { articles: [], total: 0 };
    }

    const limit = max ? parseInt(max) : 20;
    const baseUrl = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

    try {
      // Search PubMed
      const searchUrl = `${baseUrl}/esearch.fcgi?db=pubmed&retmax=${limit}&retmode=json&sort=relevance&term=${encodeURIComponent(query)}`;
      const searchRes = await fetch(searchUrl);
      const searchData = await searchRes.json();
      const ids = searchData?.esearchresult?.idlist || [];

      if (ids.length === 0) return { articles: [], total: 0 };

      // Fetch article details
      const fetchUrl = `${baseUrl}/efetch.fcgi?db=pubmed&id=${ids.join(',')}&retmode=xml&rettype=abstract`;
      const fetchRes = await fetch(fetchUrl);
      const xml = await fetchRes.text();

      const articles = this.parsePubMedXML(xml);

      return {
        articles,
        total: parseInt(searchData?.esearchresult?.count || '0'),
      };
    } catch (err) {
      return { articles: [], total: 0, error: 'PubMed API unavailable' };
    }
  }

  @Post('pubmed/import')
  async importPubMed(@Body() body: {
    articles: any[];
    researcherId?: string;
    departmentId?: string;
  }) {
    const imported: any[] = [];
    for (const article of body.articles) {
      // Parse date safely
      let pubDate: Date | null = null;
      if (article.pubDate) {
        const d = new Date(article.pubDate);
        if (!isNaN(d.getTime())) pubDate = d;
      }

      const pub = await this.prisma.publication.create({
        data: {
          title: article.title || 'Untitled',
          authors: article.authors || null,
          abstract: article.abstract || null,
          journal: article.journal || null,
          publicationDate: pubDate,
          doi: article.doi || null,
          pubmedId: article.pubmedId || null,
          externalLink: article.externalLink || (article.pubmedId
            ? `https://pubmed.ncbi.nlm.nih.gov/${article.pubmedId}/`
            : null),
          visibility: 'internal',
          status: 'draft',
          departmentId: body.departmentId || null,
        },
      });

      if (body.researcherId) {
        await this.prisma.publicationResearcher.create({
          data: {
            publicationId: pub.id,
            researcherId: body.researcherId,
            isPrimary: true,
          },
        });
      }

      imported.push(pub);
    }

    return { imported: imported.length, publications: imported };
  }

  @Get('orcid/:orcid')
  async fetchOrcid(@Param('orcid') orcid: string) {
    if (!orcid) return null;

    try {
      const url = `https://pub.orcid.org/v3.0/${orcid}/record`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });

      if (!res.ok) return { error: 'ORCID profile not found' };

      const data = await res.json();
      const person = data?.person;
      const name = person?.name;
      const givenNames = name?.['given-names']?.value || '';
      const familyName = name?.['family-name']?.value || '';
      const bio = person?.biography?.content || null;

      // Extract works (publications)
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
            doi: this.extractDoi(summary),
            externalLink: summary?.url?.value || null,
            type: summary?.type || null,
          });
        }
      }

      return {
        orcid,
        firstName: givenNames,
        lastName: familyName,
        bio,
        works,
        worksCount: works.length,
      };
    } catch {
      return { error: 'ORCID API unavailable' };
    }
  }

  @Post('orcid/create-researcher')
  async createResearcherFromOrcid(@Body() body: {
    orcid: string;
    firstName: string;
    lastName: string;
    departmentId?: string;
  }) {
    // Check if researcher already exists with this ORCID
    const existing = await this.prisma.researcherProfile.findFirst({
      where: { orcid: body.orcid },
    });
    if (existing) return { researcher: existing, created: false };

    const researcher = await this.prisma.researcherProfile.create({
      data: {
        firstName: body.firstName,
        lastName: body.lastName,
        orcid: body.orcid,
        email: `${body.firstName.toLowerCase()}.${body.lastName.toLowerCase()}@lurieresearch.org`,
        institution: 'Lurie Research Institute',
        status: 'draft',
        visibility: 'internal',
        verified: false,
        departmentId: body.departmentId || null,
      },
    });

    return { researcher, created: true };
  }

  private parsePubMedXML(xml: string): any[] {
    const articles: any[] = [];
    const articleRegex = /<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g;
    let match;

    while ((match = articleRegex.exec(xml)) !== null) {
      const articleXml = match[1];
      const pmidMatch = articleXml.match(/<PMID[^>]*>(\d+)<\/PMID>/);
      const titleMatch = articleXml.match(/<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/);
      const abstractMatch = articleXml.match(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/);
      const journalMatch = articleXml.match(/<Title>([\s\S]*?)<\/Title>/);
      const doiMatch = articleXml.match(/<ELocationID[^>]*EIdType="doi"[^>]*>([\s\S]*?)<\/ELocationID>/);

      // Parse authors
      const authors: string[] = [];
      const authorRegex = /<Author[^>]*>([\s\S]*?)<\/Author>/g;
      let authorMatch;
      while ((authorMatch = authorRegex.exec(articleXml)) !== null) {
        const lastName = authorMatch[1].match(/<LastName>([^<]*)<\/LastName>/)?.[1] || '';
        const foreName = authorMatch[1].match(/<ForeName>([^<]*)<\/ForeName>/)?.[1] || '';
        if (lastName) authors.push(`${lastName} ${foreName}`.trim());
      }

      // Parse pub date
      const yearMatch = articleXml.match(/<Year>(\d+)<\/Year>/);
      const monthMatch = articleXml.match(/<Month>(\w+)<\/Month>/);
      const dayMatch = articleXml.match(/<Day>(\d+)<\/Day>/);
      const months: Record<string, number> = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
      const pubDate = yearMatch
        ? `${yearMatch[1]}-${String(monthMatch ? (months[monthMatch[1]] || 1) : 1).padStart(2, '0')}-${String(dayMatch ? parseInt(dayMatch[1]) : 1).padStart(2, '0')}`
        : null;

      articles.push({
        pubmedId: pmidMatch?.[1] || null,
        title: this.cleanXmlText(titleMatch?.[1] || 'Untitled'),
        abstract: this.cleanXmlText(abstractMatch?.[1] || ''),
        journal: journalMatch?.[1] || null,
        doi: doiMatch?.[1] || null,
        authors: authors.join(', ') || null,
        pubDate,
      });
    }

    return articles;
  }

  private cleanXmlText(text: string): string {
    return text
      .replace(/<[^>]*>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .trim();
  }

  private extractDoi(summary: any): string | null {
    const extIds = summary?.['external-ids']?.['external-id'] || [];
    for (const id of extIds) {
      if (id?.['external-id-type'] === 'doi') return id?.['external-id-value'] || null;
    }
    return null;
  }

  // ── Institution Auto-Assign ──────────────────────────────────────

  @Get('institutions')
  getInstitutions() {
    return { institutions: US_RESEARCH_INSTITUTIONS };
  }

  @Post('auto-assign')
  async autoAssignByInstitution(@Body() body: { institution: string }) {
    const { institution } = body;
    if (!institution) return { error: 'Institution is required' };

    // Find all researchers whose institution field contains the selected institution
    const researchers = await this.prisma.researcherProfile.findMany({
      where: {
        institution: { contains: institution, mode: 'insensitive' },
      },
      include: { department: true },
    });

    if (researchers.length === 0) {
      return { matched: 0, assigned: 0, researchers: [] };
    }

    // Get all departments for smart matching
    const departments = await this.prisma.department.findMany();

    // Smart match: map institution keywords → department
    const keywordMap = buildKeywordMap(departments);

    let assigned = 0;
    const results: any[] = [];

    for (const researcher of researchers) {
      const instName = researcher.institution || '';

      // Find best matching department using direct map + keyword fallback
      const bestDept = findBestDepartment(instName, departments, keywordMap);

      if (bestDept && researcher.departmentId !== bestDept) {
        await this.prisma.researcherProfile.update({
          where: { id: researcher.id },
          data: { departmentId: bestDept },
        });
        assigned++;
        const dept = departments.find(d => d.id === bestDept);
        results.push({
          id: researcher.id,
          name: `${researcher.firstName} ${researcher.lastName}`,
          institution: researcher.institution,
          previousDepartment: researcher.department?.name || 'None',
          newDepartment: dept?.name || 'Unknown',
        });
      } else {
        results.push({
          id: researcher.id,
          name: `${researcher.firstName} ${researcher.lastName}`,
          institution: researcher.institution,
          previousDepartment: researcher.department?.name || 'None',
          newDepartment: researcher.department?.name || 'None',
          skipped: true,
        });
      }
    }

    return { matched: researchers.length, assigned, researchers: results };
  }
}

// ── US Research Institutions (curated list) ─────────────────────────
const US_RESEARCH_INSTITUTIONS = [
  // Ivy League
  'Harvard University',
  'Yale University',
  'Princeton University',
  'Columbia University',
  'Brown University',
  'Dartmouth College',
  'University of Pennsylvania',
  'Cornell University',

  // Top Private Universities
  'Stanford University',
  'Massachusetts Institute of Technology',
  'California Institute of Technology',
  'University of Chicago',
  'Northwestern University',
  'Duke University',
  'Johns Hopkins University',
  'Vanderbilt University',
  'Washington University in St. Louis',
  'Emory University',
  'University of Southern California',
  'New York University',
  'Boston University',
  'Tufts University',
  'Georgetown University',
  'Carnegie Mellon University',
  'Case Western Reserve University',
  'University of Rochester',
  'Tulane University',
  'Wake Forest University',
  'Rice University',
  'University of Notre Dame',

  // Top Public Universities
  'University of California, San Francisco',
  'University of California, Los Angeles',
  'University of California, San Diego',
  'University of California, Berkeley',
  'University of California, Davis',
  'University of California, Irvine',
  'University of Michigan',
  'University of Washington',
  'University of North Carolina at Chapel Hill',
  'University of Wisconsin-Madison',
  'University of Texas Southwestern Medical Center',
  'University of Texas MD Anderson Cancer Center',
  'University of Texas at Austin',
  'University of Illinois at Chicago',
  'University of Illinois Urbana-Champaign',
  'University of Florida',
  'University of Minnesota',
  'Ohio State University',
  'Pennsylvania State University',
  'University of Pittsburgh',
  'University of Colorado',
  'University of Arizona',
  'University of Utah',
  'University of Alabama at Birmingham',
  'University of Iowa',
  'University of Kansas Medical Center',
  'University of Kentucky',
  'University of Maryland',
  'University of Massachusetts',
  'University of Miami',
  'University of Virginia',
  'Indiana University',
  'Michigan State University',
  'Rutgers University',
  'Purdue University',
  'Oregon Health & Science University',
  'University of Connecticut',
  'University of Nebraska Medical Center',

  // Major Academic Hospitals & Research Centers
  'Mayo Clinic',
  'Cleveland Clinic',
  'Massachusetts General Hospital',
  'Brigham and Women\'s Hospital',
  'Boston Children\'s Hospital',
  'Children\'s Hospital of Philadelphia',
  'Cincinnati Children\'s Hospital',
  'Ann & Robert H. Lurie Children\'s Hospital of Chicago',
  'St. Jude Children\'s Research Hospital',
  'Memorial Sloan Kettering Cancer Center',
  'Dana-Farber Cancer Institute',
  'Fred Hutchinson Cancer Center',
  'National Institutes of Health',
  'Scripps Research Institute',
  'Broad Institute',
  'Cold Spring Harbor Laboratory',
  'Howard Hughes Medical Institute',
  'Baylor College of Medicine',
  'Icahn School of Medicine at Mount Sinai',
  'Weill Cornell Medicine',
  'University of Texas Health Science Center',
  'Medical University of South Carolina',
  'University of New Mexico Health Sciences Center',
  'University of Oklahoma Health Sciences Center',
  'University of Arkansas for Medical Sciences',
  'University of Mississippi Medical Center',
  'West Virginia University',
  'University of Vermont',
  'Dartmouth-Hitchcock Medical Center',
  'Geisel School of Medicine at Dartmouth',
];

// ── Smart keyword → department mapping ──────────────────────────────
// Direct institution → department mappings for clear 1:1 matches only.
// We do NOT map "Lurie Children's" because its researchers span multiple
// pediatric departments — they keep their existing assignments.
const INSTITUTION_DEPT_MAP: Record<string, string[]> = {
  // Northwestern → Feinberg School of Medicine
  'northwestern university': ['feinberg', 'school of medicine'],
  // Cancer centers → Oncology
  'md anderson cancer center': ['oncology', 'cancer'],
  'memorial sloan kettering cancer center': ['oncology', 'cancer'],
  'dana-farber cancer institute': ['oncology', 'cancer'],
  'fred hutchinson cancer center': ['oncology', 'cancer'],
  // Major research universities → Biomedical / Translational
  'johns hopkins university': ['school of medicine', 'biomedical'],
  'stanford university': ['biomedical', 'translational'],
  'harvard university': ['biomedical', 'translational'],
  'mayo clinic': ['translational', 'biomedical'],
  'cleveland clinic': ['translational', 'biomedical'],
  'national institutes of health': ['biomedical', 'translational'],
};

function buildKeywordMap(departments: any[]): Map<string, string> {
  const map = new Map<string, string>();

  for (const dept of departments) {
    const name = (dept.name as string).toLowerCase();

    if (name.includes('cardiology') || name.includes('heart')) {
      map.set('cardiology', dept.id); map.set('heart', dept.id);
      map.set('cardiovascular', dept.id);
    }
    if (name.includes('oncology') || name.includes('cancer')) {
      map.set('oncology', dept.id); map.set('cancer', dept.id);
      map.set('tumor', dept.id);
    }
    if (name.includes('neurology') || name.includes('neuroscience') || name.includes('brain')) {
      map.set('neurology', dept.id); map.set('neuroscience', dept.id);
      map.set('brain', dept.id);
    }
    if (name.includes('neonatology') || name.includes('newborn') || name.includes('nicu')) {
      map.set('neonatology', dept.id); map.set('newborn', dept.id);
      map.set('nicu', dept.id);
    }
    if (name.includes('surgery') || name.includes('surgical')) {
      map.set('surgery', dept.id); map.set('surgical', dept.id);
    }
    if (name.includes('genetics') || name.includes('genomics') || name.includes('genomic')) {
      map.set('genetics', dept.id); map.set('genomics', dept.id);
      map.set('genomic', dept.id);
    }
    if (name.includes('biomedical') || name.includes('bioengineering')) {
      map.set('biomedical', dept.id); map.set('bioengineering', dept.id);
    }
    if (name.includes('translational')) {
      map.set('translational', dept.id);
    }
    if (name.includes('population') || name.includes('public health') || name.includes('epidemiology')) {
      map.set('population', dept.id); map.set('public health', dept.id);
      map.set('epidemiology', dept.id); map.set('health equity', dept.id);
    }
    if (name.includes('feinberg') || name.includes('school of medicine')) {
      map.set('feinberg', dept.id); map.set('school of medicine', dept.id);
    }
    // Pediatric — only as a fallback, not for "children's" keyword in institution names
    if (name.includes('pediatric')) {
      map.set('pediatric', dept.id);
    }
  }

  return map;
}

function findBestDepartment(
  institution: string,
  departments: any[],
  keywordMap: Map<string, string>,
): string | null {
  const instLower = institution.toLowerCase();

  // 1. Check direct institution→department mappings first
  for (const [instKey, keywords] of Object.entries(INSTITUTION_DEPT_MAP)) {
    if (instLower.includes(instKey)) {
      // Find the first department that matches any of the keywords
      for (const kw of keywords) {
        const deptId = keywordMap.get(kw);
        if (deptId) return deptId;
      }
    }
  }

  // 2. Fall back to keyword matching against the institution name
  let bestDept: string | null = null;
  let bestScore = 0;

  for (const [keyword, deptId] of keywordMap) {
    if (instLower.includes(keyword) && keyword.length > bestScore) {
      bestDept = deptId;
      bestScore = keyword.length;
    }
  }

  return bestDept;
}

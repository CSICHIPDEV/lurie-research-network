// ResearchHub Shared Types

export type Visibility = 'public' | 'internal' | 'department' | 'admin' | 'draft';

export type ProfileStatus = 'draft' | 'submitted' | 'needs_changes' | 'approved' | 'published' | 'archived';

export type CollaborationStatus = 'submitted' | 'under_review' | 'assigned' | 'in_discussion' | 'accepted' | 'declined' | 'closed';

export type UserRole = 'super_admin' | 'research_admin' | 'department_admin' | 'researcher' | 'viewer';

export interface ResearcherSummary {
  id: string;
  firstName: string;
  lastName: string;
  credentials?: string;
  title?: string;
  department?: string;
  shortBio?: string;
  photoUrl?: string;
  expertiseTags: string[];
  publicationCount: number;
  projectCount: number;
  verified: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

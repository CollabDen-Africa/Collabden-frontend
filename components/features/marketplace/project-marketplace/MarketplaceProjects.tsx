"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProjectHeader } from './ui-parts/ProjectHeader';
import MarketplaceBrowsingSection from './MarketplaceBrowsingSection';
import { FeaturedCarousel } from './ui-parts/FeaturedProjectCarousel';
import { GenreFilters } from './ui-parts/GenreFilters';
import { useProjects } from '@/hooks/projects/useProjects';
import { useAuth } from '@/context/AuthContext';
import { useCollaborator } from '@/hooks/collaborator/useCollaborator';
import {
  EMPTY_PROJECT_FILTERS,
  hasActiveFilters,
  projectFilterParams,
  type ProjectFilters,
} from '@/lib/marketplace-project-filters';

const formatDate = (value?: string | null) =>
  value
    ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
    : 'Not specified';

const ITEMS_PER_PAGE = 6;

const sortParamsMap: Record<string, { sortBy?: string; sortOrder?: 'asc' | 'desc' }> = {
  'Most Relevant': {},
  'Newest': { sortBy: 'createdAt', sortOrder: 'desc' },
  'Highest Budget': { sortBy: 'budget', sortOrder: 'desc' },
  'Deadline Soonest': { sortBy: 'endDate', sortOrder: 'asc' },
};

export default function MarketplaceProjects() {
  const { user } = useAuth();
  const { useMarketplaceProjects, useMyApplications, useProjectDetail } = useProjects();
  const urlProjectId = useSearchParams().get('projectId');
  const [requestedProject, setRequestedProject] = useState<any | null>(null);
  const sharedHandledRef = useRef(false);

  // --- Filter state (owned here, passed to backend query) ---
  const [selectedGenre, setSelectedGenre] = useState<string>('All Genres');
  const [filters, setFilters] = useState<ProjectFilters>(EMPTY_PROJECT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState<number>(1);
  const [sortBy, setSortBy] = useState<string>('Most Relevant');

  const handleGenreSelect = (genre: string) => {
    setSelectedGenre(genre);
    setPage(1);
  };

  const handleToggleFilter = (key: keyof ProjectFilters, option: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(option) ? prev[key].filter((o) => o !== option) : [...prev[key], option],
    }));
    setPage(1);
  };

  // Wait for a pause in typing before searching
  useEffect(() => {
    const id = window.setTimeout(() => {
      setSearch((prev) => {
        const next = searchInput.trim();
        if (next !== prev) setPage(1);
        return next;
      });
    }, 350);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    setPage(1);
  };

  const handlePageChange = (p: number) => setPage(p);

  const handleClearFilters = () => {
    setSelectedGenre('All Genres');
    setFilters(EMPTY_PROJECT_FILTERS);
    setSearchInput('');
    setSearch('');
    setSortBy('Most Relevant');
    setPage(1);
  };

  // --- Backend query ---
  // Search, genre, role, compensation, deadline, sorting and paging are all done by the backend.
  const queryFilters = {
    genre: selectedGenre !== 'All Genres' ? selectedGenre : undefined,
    search: search || undefined,
    ...projectFilterParams(filters),
    page,
    limit: ITEMS_PER_PAGE,
    ...sortParamsMap[sortBy],
  };

  const { data, isLoading, isError } = useMarketplaceProjects(queryFilters);
  const { data: myApplications = [] } = useMyApplications();
  const { data: apiGenres } = useCollaborator().useMarketplaceGenres();

  const toCard = (project: any) => {
    const isCollaborator = Boolean(
      user?.id &&
      ((project as any).collaborators || []).some(
        (c: any) => (c.userId === user.id || c.user?.id === user.id) && c.isActive !== false
      )
    );
    const isOwner = Boolean(
      user?.id &&
      (project.owner?.id === user.id || (project as any).ownerId === user.id || isCollaborator)
    );
    const hasPendingApplication = Array.isArray(myApplications) && myApplications.some(
      (app: any) => app.projectId === project.id && app.status === 'PENDING'
    );

    return {
      id: project.id,
      title: project.name,
      description: project.description || 'No description provided.',
      genres: project.genre ? [project.genre] : [],
      roles: project.requiredRoles || [],
      pricingType: project.pricingType || null,
      isVolunteer: (project.pricingType || '').toUpperCase() === 'VOLUNTEER',
      compensation:
        (project.pricingType || '').toUpperCase() === 'VOLUNTEER'
          ? 'Volunteer'
          : project.budget !== null && project.budget !== undefined
          ? `${project.pricingType === 'hourly' ? '' : 'Budget '}₦${Number(project.budget).toLocaleString()}`
          : 'Not specified',
      duration:
        project.startDate && project.endDate
          ? `${formatDate(project.startDate)} – ${formatDate(project.endDate)}`
          : 'Not specified',
      deadline: formatDate(project.endDate),
      deadlineAt: project.endDate ?? null,
      startAt: project.startDate ?? null,
      budgetAmount: project.budget !== null && project.budget !== undefined ? Number(project.budget) : null,
      applicants: project._count?.applications || 0,
      authorName:
        project.owner?.displayName ||
        project.owner?.legalName ||
        'Project owner',
      authorVerified: Boolean((project.owner as any)?.identityVerified),
      authorInitials: (
        project.owner?.displayName ||
        project.owner?.legalName ||
        'PO'
      ).slice(0, 2).toUpperCase(),
      postedAt: formatDate(project.createdAt),
      openRolesCount: project.requiredRoles?.length || 0,
      badge: project.genre || 'Project',
      openRoles: `${project.requiredRoles?.length || 0} position${(project.requiredRoles?.length || 0) === 1 ? '' : 's'}`,
      image: '',
      coverImageUrl: project.coverImageUrl || null,
      isOwner,
      hasPendingApplication,
    };
  };

  const allCards = useMemo(() => (data?.projects || []).map(toCard), [data, myApplications, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const projects = allCards;
  const meta = data?.meta ?? { total: 0, page: 1, limit: ITEMS_PER_PAGE, totalPages: 1 };
  const showFeatured = !search && !hasActiveFilters(filters);


  // Shared link (?projectId=): use the project from this page if it is there, otherwise fetch it,
  // so the summary opens even when the project is not on the current page of results.
  const inPage = urlProjectId ? projects.find((p) => p.id === urlProjectId) : undefined;
  const { data: sharedDetail } = useProjectDetail(urlProjectId && !inPage ? urlProjectId : '');
  useEffect(() => {
    if (!urlProjectId || sharedHandledRef.current) return;
    const card = inPage ?? (sharedDetail && (sharedDetail as any).id === urlProjectId ? toCard(sharedDetail) : null);
    if (card) {
      sharedHandledRef.current = true;
      setRequestedProject(card);
    }
  }, [urlProjectId, inPage, sharedDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full flex flex-col h-full animate-in fade-in duration-500">

      <header className="mb-8 flex flex-col justify-between gap-4">
        <div className="flex w-full my-2.5">
          <ProjectHeader value={searchInput} onChange={setSearchInput} />
        </div>
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Project Marketplace</h1>
          <p className="text-white/70 text-sm">
            Discover, pitch, and collaborate on high-quality projects.
          </p>
        </div>
      </header>

      {showFeatured && (
        <section className="w-full">
          <FeaturedCarousel featuredProjects={projects.slice(0, 5)} onView={(p) => setRequestedProject(p)} />
        </section>
      )}

      <section className="w-full mb-8">
        <GenreFilters selectedGenre={selectedGenre} onSelect={handleGenreSelect} genres={apiGenres} />
      </section>

      <section className="w-full">
        {isError ? (
          <div className="py-12 text-center text-red-300">
            {search ? 'Search is unavailable right now. Clear the search to browse all projects.' : 'Unable to load marketplace projects.'}
            {search && (
              <button onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }} className="block mx-auto mt-3 text-sm text-primary-green hover:underline">
                Clear search
              </button>
            )}
          </div>
        ) : (
          <MarketplaceBrowsingSection
            projects={projects}
            meta={meta}
            isLoading={isLoading}
            selectedGenre={selectedGenre}
            filters={filters}
            onToggleFilter={handleToggleFilter}
            onClearAll={handleClearFilters}
            sortBy={sortBy}
            onSortChange={handleSortChange}
            currentPage={meta.page || page}
            onPageChange={handlePageChange}
            requestedProject={requestedProject}
            onRequestHandled={() => setRequestedProject(null)}
          />
        )}
      </section>
    </div>
  );
}

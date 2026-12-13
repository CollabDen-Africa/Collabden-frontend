"use client";

import React, { useState, useEffect, useRef } from "react";
import DirectoryFilters from "./DirectoryFilters";
import CollaboratorCard from "./CollaboratorCard";
import { FiSearch, FiChevronDown, FiFilter } from "react-icons/fi";
import { useCollaboratorDirectory } from "@/hooks/collaborator/useCollaboratorDirectory";
import { usePublicConfig } from "@/hooks/config/usePublicConfig";
import { getCollaboratorGenres } from "@/lib/collaborator-genres";
import { buildDirectoryQuery, getCollaboratorName, getCollaboratorRole, getCollaboratorStats, getSortOptions } from "@/lib/collaborator-directory";
import { Pagination } from "@/components/ui/Pagination";
import { getFriendlyMessage } from "@/lib/error-messages";

const ROLE_OPTIONS = ["All Genres", "Producers", "Engineers", "Vocalists", "Instrumentalists", "Songwriters", "Mix & Master"];

interface CollaboratorSearchProps {
  initialSearchQuery?: string;
  initialRole?: string;
}

export default function CollaboratorSearch({ initialSearchQuery = "", initialRole = "All Genres" }: CollaboratorSearchProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(initialSearchQuery);
  
  // Sidebar Filter State
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({
    availability: ["Open to collaborate"],
    roles: [initialRole],
    rating: ["All Rating"],
  });

  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState("Most relevant");
  const [page, setPage] = useState(1);

  // Admin switches (ratings visible or not) come from GET /config
  const { config } = usePublicConfig();
  const ratingsVisible = config.marketplace.showCollaboratorRatings;
  const SORT_OPTIONS = getSortOptions(ratingsVisible);

  // Filters, sorting and paging all happen on the server
  const query = buildDirectoryQuery({
    search: debouncedSearchQuery,
    availability: activeFilters.availability,
    roles: activeFilters.roles,
    rating: activeFilters.rating,
    sortLabel: sortBy,
    page,
    ratingsVisible,
  });
  const { data, isLoading, isError, error, isFetching } = useCollaboratorDirectory(query);
  const collaborators = data?.collaborators ?? [];
  const totalPages = data?.meta.totalPages ?? 1;
  const totalItems = data?.meta.total ?? collaborators.length;

  // Back to page 1 whenever a filter, the search or the sort changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchQuery, activeFilters, sortBy]);

  // A sort that depends on ratings disappears when ratings get hidden
  useEffect(() => {
    if (!SORT_OPTIONS.includes(sortBy)) setSortBy("Most relevant");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratingsVisible, sortBy]);

  // Refs for closing dropdowns on outside click
  const roleRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  useEffect(() => {
      setActiveFilters(prev => ({
        ...prev,
        roles: [initialRole]
      }));
    }, [initialRole]);

  // Click outside listener for custom dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) setIsRoleDropdownOpen(false);
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setIsSortDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleFilter = (categoryId: string, option: string) => {
    setActiveFilters((prev) => {
      const currentSelections = prev[categoryId] || [];
      if (option.startsWith("All ")) {
        return { ...prev, [categoryId]: [option] };
      }
      let updatedSelections = currentSelections.filter(item => !item.startsWith("All "));
      if (updatedSelections.includes(option)) {
        updatedSelections = updatedSelections.filter(item => item !== option);
      } else {
        updatedSelections = [...updatedSelections, option];
      }
      if (updatedSelections.length === 0) {
        if (categoryId === "roles") updatedSelections = ["All Genres"];
        if (categoryId === "rating") updatedSelections = ["All Rating"];
      }
      return { ...prev, [categoryId]: updatedSelections };
    });
  };

  // Helper to sync the Top Role Dropdown with the Sidebar Filters
  const handleTopRoleSelect = (role: string) => {
    setActiveFilters(prev => ({ ...prev, roles: [role] }));
    setIsRoleDropdownOpen(false);
  };

  const displayData = collaborators;

  // Determines current active role label for top button
  const currentRoleLabel = activeFilters.roles.length === 1 && !activeFilters.roles.includes("All Genres") 
    ? activeFilters.roles[0] 
    : "All roles";

  return (
    <div className="relative w-full h-full overflow-hidden flex justify-center transition-all duration-300">
      <main className="relative z-10 w-full flex flex-col items-center">
        
        {/* Top Search & Filter Actions Row */}
        <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-4 lg:gap-5 mb-8">
          
          <div className="flex w-full max-w-281 gap-3">
            {/* Mobile Filter Toggle */}
            <button 
              onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
              className="lg:hidden h-10 px-4 bg-white/10 rounded-full flex items-center justify-center border border-white/5 shrink-0 hover:bg-white/20 transition-colors"
            >
              <FiFilter className="text-white/80" size={16} />
            </button>

            {/* Search Input */}
            <div className="flex-1 h-10 w-full bg-white/10 rounded-[50px] flex items-center px-0.5 sm:px-2.5 gap-2.5 backdrop-blur-md border border-white/5 focus-within:border-primary-green/50 transition-colors">
              <FiSearch className="text-white/80 shrink-0 ml-2" size={14} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by collaborator name..."
                className="flex-1 bg-transparent border-none outline-none font-sans text-[14px] leading-4 text-white placeholder:text-text-muted"
              />
            </div>
          </div>

          {/* Role Dropdown Button */}
          <div className="relative w-full lg:w-auto shrink-0" ref={roleRef}>
            <button 
              onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
              className="w-full lg:w-49.25 h-9.5 bg-primary-green transition-colors rounded-[20px] flex items-center justify-between px-4 shadow-sm"
            >
              <div className="flex items-center gap-2 justify-center mx-auto">
                <FiFilter size={14} className="text-whit" />
                <span className="font-sans font-medium text-[12px] leading-3.5 text-white truncate max-w-30">
                  {currentRoleLabel}
                </span>
              </div>
              <FiChevronDown className="text-white" />
            </button>

            {/* Role Dropdown Menu */}
            {isRoleDropdownOpen && (
              <div className="absolute top-11.5 right-0 w-full lg:w-49.25 bg-popover backdrop-blur-lg border border-border-muted rounded-2xl overflow-hidden shadow-2xl z-50">
                {ROLE_OPTIONS.map((role) => (
                  <button
                    key={role}
                    onClick={() => handleTopRoleSelect(role)}
                    className="w-full text-left px-4 py-3 font-sans text-[13px] text-white hover:bg-white/10 transition-colors"
                  >
                    {role === "All Genres" ? "All roles" : role}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Layout Area */}
        <div className="w-full flex flex-col lg:flex-row gap-2.5">
          
          {/* Left Sidebar (Filters) */}
          <aside className={`w-full lg:w-53.5 shrink-0 ${isMobileFilterOpen ? "block mb-6" : "hidden lg:block"}`}>
            <div className="sticky top-29">
              <DirectoryFilters 
                activeFilters={activeFilters} 
                onToggleFilter={handleToggleFilter} 
                hideRating={!ratingsVisible}
              />
            </div>
          </aside>

          {/* Right Area (Grid) */}
          <div className="flex-1 w-full max-w-282 flex flex-col gap-8">
            
            {/* Results Header */}
            <div className="flex flex-wrap items-center justify-between w-full max-w-280 gap-4">
              <h1 className="font-sans font-medium text-[24px] leading-7 text-white">
                {totalItems} Collaborators
              </h1>

              {/* Sort Dropdown Button */}
              <div className="relative w-full sm:w-auto sm:shrink-0" ref={sortRef}>
                <button 
                  onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                  className="h-8 w-full sm:w-auto px-5 bg-black/15 rounded-full flex items-center justify-between sm:justify-center gap-2 hover:bg-white/20 transition-colors border border-white/5"
                >
                  <span className="font-sans font-medium text-[14px] leading-4 text-white/80">
                    {sortBy}
                  </span>
                  <FiChevronDown className="text-white/60" />
                </button>

                {/* Sort Dropdown Menu */}
                {isSortDropdownOpen && (
                  <div className="absolute top-10 left-0 right-0 sm:left-auto sm:w-40 bg-popover backdrop-blur-lg border border-border-muted rounded-xl overflow-hidden shadow-2xl z-50">
                    {SORT_OPTIONS.map((option) => (
                      <button
                        key={option}
                        onClick={() => {
                          setSortBy(option);
                          setIsSortDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 font-sans text-[13px] hover:bg-white/10 transition-colors ${
                          sortBy === option ? "text-primary-green font-semibold" : "text-white"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cards Grid */}
            {isLoading ? <div className="w-full py-20 text-center text-white/60">Loading collaborators…</div> : isError ? <div className="w-full py-20 text-center text-red-300">{getFriendlyMessage(error, "collaborators.search")}</div> : displayData.length === 0 ? (
              <div className="w-full py-20 text-center bg-black/30 backdrop-blur-md rounded-[30px] border border-white/5">
                <p className="text-white/60">No collaborators found matching your exact filters.</p>
                <button 
                  onClick={() => {
                    setSearchQuery("");
                    setActiveFilters({ availability: [], roles: ["All Genres"], rating: ["All Rating"] });
                  }} 
                  className="mt-4 text-primary-green hover:underline text-sm font-medium"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-6 w-full">
                {displayData.map((creator) => (
                  <CollaboratorCard key={creator.id} userId={creator.id} name={getCollaboratorName(creator)} role={getCollaboratorRole(creator)} bio={creator.bio || "No bio provided."} genres={getCollaboratorGenres(creator)} image={creator.avatarUrl || undefined} openToCollaborate={creator.openToCollaborate} isVerified={Boolean(creator.identityVerified || creator.isVerified)} stats={getCollaboratorStats(creator)} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className={`w-full transition-opacity ${isFetching ? "opacity-60" : ""}`}>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  currentItemsCount={collaborators.length}
                  totalItems={totalItems}
                  itemName="collaborators"
                />
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
}

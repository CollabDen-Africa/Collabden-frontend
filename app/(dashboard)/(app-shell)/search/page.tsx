"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FiAlertCircle, FiSearch, FiX } from "react-icons/fi";
import { useDashboardSearch } from "@/hooks/dashboard/useDashboardSearch";
import {
  MAX_QUERY_LENGTH,
  MIN_QUERY_LENGTH,
  PREVIEW_LIMIT,
  TAB_LIMIT,
  TYPE_LABEL,
  countByType,
  isSearchable,
  normalizeQuery,
  parseSearchType,
  totalCount,
} from "@/lib/search-results";
import { SEARCH_TYPES, type DashboardSearchResponse, type SearchType } from "@/types/search.types";
import { AgreementRow, FileRow, PersonRow, ProjectRow, TaskRow } from "./_components/ResultRows";

function renderGroup(type: SearchType, data: DashboardSearchResponse, q: string) {
  const g = data.results[type];
  if (!g) return null;
  switch (type) {
    case "projects": return g.items.map((h) => <ProjectRow key={h.id} hit={h} q={q} />);
    case "collaborators": return g.items.map((h) => <PersonRow key={h.id} hit={h} q={q} />);
    case "agreements": return g.items.map((h) => <AgreementRow key={h.id} hit={h} q={q} />);
    case "tasks": return g.items.map((h) => <TaskRow key={h.id} hit={h} q={q} />);
    case "files": return g.items.map((h) => <FileRow key={h.id} hit={h} q={q} />);
  }
}

function Spinner() {
  return (
    <div className="w-full py-20 flex justify-center" role="status" aria-label="Loading results">
      <div className="w-8 h-8 border-2 border-primary-green/30 border-t-primary-green rounded-full animate-spin" />
    </div>
  );
}

function Message({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="w-full py-20 px-6 flex flex-col items-center justify-center bg-white/2 border border-white/5 rounded-[30px]">
      <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-5 text-white/30">{icon}</div>
      <h3 className="font-raleway font-bold text-[18px] text-white mb-2 text-center">{title}</h3>
      <p className="font-sans text-[14px] text-white/50 text-center max-w-md">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function SearchResultsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQuery = normalizeQuery(searchParams.get("q") || "");
  const tab = parseSearchType(searchParams.get("type"));

  // The input is local so typing stays instant; the URL follows after a short pause.
  const [input, setInput] = useState(urlQuery);

  useEffect(() => {
    // Keep in sync when the query changes from outside (e.g. the dashboard search bar).
    setInput((cur) => (normalizeQuery(cur) === urlQuery ? cur : urlQuery));
  }, [urlQuery]);

  const updateUrl = useCallback(
    (next: { q?: string; type?: SearchType | "all" }) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next.q !== undefined) params.set("q", next.q);
      if (next.type !== undefined) (next.type === "all" ? params.delete("type") : params.set("type", next.type));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const q = normalizeQuery(input);
    if (q === urlQuery) return;
    const t = setTimeout(() => updateUrl({ q }), 350);
    return () => clearTimeout(t);
  }, [input, urlQuery, updateUrl]);

  const searchable = isSearchable(urlQuery);

  // Always load the grouped overview (also supplies the tab counts)...
  const overview = useDashboardSearch(urlQuery, { limit: PREVIEW_LIMIT });
  // ...and a deeper single-type query when a tab is open.
  const tabQuery = useDashboardSearch(urlQuery, {
    types: tab === "all" ? undefined : [tab],
    limit: TAB_LIMIT,
    enabled: tab !== "all",
  });

  const active = tab === "all" ? overview : tabQuery;
  const data = active.data;
  const counts = useMemo(() => countByType(overview.data), [overview.data]);
  const stale = active.isPlaceholderData || (active.isFetching && !!data);

  const visibleTypes: SearchType[] = tab === "all" ? SEARCH_TYPES.filter((t) => data?.results[t]?.items.length) : [tab];
  const nothing = !!data && (tab === "all" ? totalCount(data) === 0 : !data.results[tab]?.items.length);

  return (
    <div className="flex flex-col gap-8 w-full max-w-232.75 mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-4">
        <h1 className="font-raleway font-bold text-[24px] lg:text-[28px] text-white">Search</h1>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            updateUrl({ q: normalizeQuery(input) });
          }}
          className="relative"
        >
          <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-white/40" size={18} />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={MAX_QUERY_LENGTH}
            placeholder="Search projects, people, agreements, tasks and files"
            aria-label="Search"
            autoFocus={!urlQuery}
            className="w-full h-13 pl-12 pr-12 bg-white/10 text-white border-2 border-transparent placeholder:text-white/40 hover:border-primary-green focus:border-primary-green rounded-full outline-none font-sans text-[15px] transition-all"
          />
          {input && (
            <button
              type="button"
              onClick={() => setInput("")}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
            >
              <FiX size={16} />
            </button>
          )}
        </form>
      </div>

      {!searchable ? (
        <Message
          icon={<FiSearch size={28} />}
          title={urlQuery ? "Keep typing" : "What are you looking for?"}
          body={`Type at least ${MIN_QUERY_LENGTH} characters. Results come from your projects, the people you work with, and the agreements, tasks and files inside your projects.`}
        />
      ) : (
        <>
          <div className="flex items-center gap-x-6 gap-y-2 flex-wrap border-b border-white/10" role="tablist">
            {(["all", ...SEARCH_TYPES] as const).map((t) => {
              const selected = tab === t;
              const c = t === "all" ? null : counts[t];
              const label = t === "all" ? "All" : TYPE_LABEL[t];
              return (
                <button
                  key={t}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => updateUrl({ type: t })}
                  className={`flex items-center gap-2 font-sans font-semibold text-[14px] pb-3 -mb-px border-b-2 transition-colors ${
                    selected ? "text-primary-green border-primary-green" : "text-white/40 border-transparent hover:text-white/80"
                  }`}
                >
                  {label}
                  {c && c.count > 0 && (
                    <span className="px-1.5 rounded-full bg-white/10 text-[11px] text-white/70">
                      {c.count}{c.hasMore ? "+" : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {active.isError && !data ? (
            <Message
              icon={<FiAlertCircle size={28} />}
              title="We couldn't run that search"
              body="Something went wrong on our side. Please try again."
              action={
                <button
                  onClick={() => active.refetch()}
                  className="px-5 h-10 rounded-full bg-white/10 border border-white/10 hover:bg-white/15 font-sans font-semibold text-[14px] text-white"
                >
                  Try again
                </button>
              }
            />
          ) : !data ? (
            <Spinner />
          ) : nothing ? (
            <Message
              icon={<FiSearch size={28} />}
              title={`No results for "${urlQuery}"`}
              body="Check the spelling or try a shorter search. You'll only see projects you're part of and people you work or are connected with."
            />
          ) : (
            <div className={`flex flex-col gap-8 transition-opacity ${stale ? "opacity-60" : ""}`} aria-busy={stale}>
              {visibleTypes.map((type) => {
                const g = data.results[type];
                if (!g) return null;
                return (
                  <section key={type} className="flex flex-col gap-3">
                    {tab === "all" && (
                      <div className="flex items-center justify-between">
                        <h2 className="font-raleway font-bold text-[16px] text-white">{TYPE_LABEL[type]}</h2>
                        {g.hasMore && (
                          <button
                            onClick={() => updateUrl({ type })}
                            className="font-sans font-semibold text-[13px] text-primary-green hover:underline"
                          >
                            See all
                          </button>
                        )}
                      </div>
                    )}
                    <div className="flex flex-col gap-2.5">{renderGroup(type, data, urlQuery)}</div>
                    {tab !== "all" && g.hasMore && (
                      <p className="font-sans text-[13px] text-white/50 text-center pt-2">
                        Showing the top {TAB_LIMIT} matches. Refine your search to narrow it down.
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full py-20 flex justify-center">
          <div className="w-8 h-8 border-2 border-primary-green/30 border-t-primary-green rounded-full animate-spin" />
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}

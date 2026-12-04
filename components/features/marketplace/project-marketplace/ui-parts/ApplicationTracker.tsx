"use client";

import React, { useMemo, useState } from "react";
import { HiOutlineChevronRight, HiChevronDown } from "react-icons/hi";
import { ViewApplicationModal } from "../application-modal/ViewApplication";
import { useProjects } from "@/hooks/projects/useProjects";
import { applicationStage, applicationStatusStyle, type ApplicationStage } from "@/lib/application-status";

const FILTERS: { key: "all" | ApplicationStage; label: string }[] = [
  { key: "all", label: "All" },
  { key: "review", label: "Under review" },
  { key: "accepted", label: "Accepted" },
  { key: "declined", label: "Declined" },
  { key: "cancelled", label: "Cancelled" },
];

/**
 * "My applications" tracker (lives on the dashboard Projects page).
 *  limit          - show only the newest N, with a "Show all" toggle
 *  hideWhenEmpty  - render nothing when the user has no applications (used on the dashboard)
 */
export function ApplicationTracker({
  limit,
  hideWhenEmpty = false,
  defaultOpen = false,
  className = "",
}: {
  limit?: number;
  hideWhenEmpty?: boolean;
  /** Start expanded (the dashboard keeps it collapsed so the page stays tidy) */
  defaultOpen?: boolean;
  className?: string;
}) {
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [filter, setFilter] = useState<"all" | ApplicationStage>("all");
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState(defaultOpen);
  const { useMyApplications } = useProjects();
  const { data: myApps = [], isLoading, refetch } = useMyApplications();

  const applications = useMemo(() => {
    const list = Array.isArray(myApps) ? myApps : [];
    return list
      .map((app: any) => ({
        id: app.id,
        rawId: app.id,
        rawStatus: app.status,
        projectId: app.projectId || app.project?.id,
        projectTitle: app.project?.name || "Project application",
        role: app.role || app.roleName || app.project?.genre || "Collaborator",
        createdAt: app.createdAt,
        dateApplied: app.createdAt ? new Date(app.createdAt).toLocaleDateString() : "Recently",
        status: applicationStatusStyle(app.status).label,
        stage: applicationStage(app.status),
        pitch: app.pitch || app.message || "",
        portfolio: app.portfolioLink || app.applicant?.portfolioLinks?.[0] || "",
      }))
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [myApps]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: applications.length };
    applications.forEach((a) => (c[a.stage] = (c[a.stage] || 0) + 1));
    return c;
  }, [applications]);

  const summary = FILTERS.filter((f) => f.key !== "all" && counts[f.key])
    .map((f) => `${counts[f.key]} ${f.label.toLowerCase()}`)
    .join(" · ");

  const filtered = filter === "all" ? applications : applications.filter((a) => a.stage === filter);
  const visible = limit && !showAll && filter === "all" ? filtered.slice(0, limit) : filtered;
  const hiddenCount = filtered.length - visible.length;

  if (hideWhenEmpty && !isLoading && applications.length === 0) return null;

  return (
    <section className={`flex flex-col w-full ${className}`} aria-label="My applications">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="my-applications-panel"
        className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 bg-white/5 border border-white/10 rounded-2xl text-left hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green/60"
      >
        <span className="flex flex-col min-w-0">
          <span className="flex items-center gap-2">
            <span className="text-xl font-bold text-foreground">My applications</span>
            <span className="px-2 py-0.5 rounded-full bg-primary-green/20 border border-primary-green/40 text-primary-green theme-light:text-[#2A6014]! text-xs font-bold">
              {isLoading ? "…" : applications.length}
            </span>
          </span>
          <span className="text-sm text-text-muted-theme mt-0.5 truncate">
            {open
              ? "Track your pitches and what happened to them."
              : summary || "Track your pitches and what happened to them."}
          </span>
        </span>
        <HiChevronDown size={22} className={`shrink-0 text-text-muted-theme transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div id="my-applications-panel" className="flex flex-col gap-3 mt-3">
          {applications.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter applications">
              {FILTERS.filter((f) => f.key === "all" || counts[f.key]).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    filter === f.key
                      ? "bg-primary-green/20 border-primary-green/50 text-primary-green theme-light:text-[#2A6014]!"
                      : "bg-white/5 border-white/10 text-text-muted-theme hover:bg-white/10"
                  }`}
                >
                  {f.label} <span className="opacity-70">({counts[f.key] ?? 0})</span>
                </button>
              ))}
            </div>
          )}

      <div className="flex flex-col gap-3">
        {isLoading ? (
          [0, 1].map((i) => <div key={i} className="h-20 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />)
        ) : visible.length === 0 ? (
          <div className="text-center p-10 bg-white/5 border border-white/10 rounded-2xl">
            <p className="text-text-muted-theme text-[14px]">
              {applications.length === 0 ? "You haven't submitted any applications yet." : "No applications match this filter."}
            </p>
          </div>
        ) : (
          visible.map((app) => {
            const st = applicationStatusStyle(app.rawStatus);
            const Icon = st.icon;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedApp(app)}
                className="group w-full text-left flex items-center gap-4 p-4 sm:p-5 bg-white/5 border border-white/10 rounded-2xl hover:border-primary-green/40 hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green/60"
              >
                <span className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${st.pill} ${st.text}`}>
                  <Icon size={18} />
                </span>

                <span className="flex flex-col flex-1 min-w-0">
                  <span className="text-[15px] font-bold text-foreground truncate group-hover:text-primary-green transition-colors">{app.projectTitle}</span>
                  <span className="text-[12.5px] text-text-muted-theme truncate">
                    {app.role} · Applied {app.dateApplied}
                  </span>
                </span>

                <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${st.pill} ${st.text}`}>{st.label}</span>
                <HiOutlineChevronRight className="text-text-muted-theme shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            );
          })
        )}

        {(hiddenCount > 0 || (showAll && limit && filtered.length > limit && filter === "all")) && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="self-center text-xs font-semibold text-primary-green theme-light:text-[#2A6014]! hover:underline cursor-pointer py-1"
          >
            {showAll ? "Show fewer" : `Show all (${filtered.length})`}
          </button>
        )}
      </div>
        </div>
      )}

      <ViewApplicationModal
        isOpen={!!selectedApp}
        onClose={() => setSelectedApp(null)}
        application={selectedApp}
        onCancelled={() => refetch()}
      />
    </section>
  );
}

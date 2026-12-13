"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FiSettings, FiMessageSquare, FiEdit3 } from "react-icons/fi";
import { IoIosArrowBack } from "react-icons/io";
import ProfileCompletion from "@/components/features/profile/ProfileCompletion";
import ProfileLeftColumn from "@/components/features/profile/ProfileLeftColumn";
import ProfileMiddleColumn from "@/components/features/profile/ProfileMiddleColumn";
import ProfileRightColumn, { type InsightItem } from "@/components/features/profile/ProfileRightColumn";
import TestimonialsSection, { type Endorsement } from "@/components/features/profile/TestimonialsSection";
import ProfileEditModal from "@/components/features/profile/ProfileEditModal";
import AddPortfolioLinkModal from "@/components/features/profile/AddPortfolioLinkModal";
import {
  EndorseSkillModal,
  EditEndorsementModal,
  TestimonialModal,
  type SharedProject,
} from "@/components/features/profile/EndorsementModals";
import { authorIdOf, projectIdOf, isSkillEndorsement } from "@/components/features/profile/TestimonialsSection";
import { MAX_PORTFOLIO_LINKS } from "@/services/profile.service";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/hooks/profile/useProfile";
import { useProfileInsights, useRecordProfileView } from "@/hooks/profile/useProfileInsights";
import { resolveUserName } from "@/lib/display-name";

const toList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

const formatMonthYear = (value: unknown): string | undefined => {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? undefined
    : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

const asCount = (...values: unknown[]): number | undefined => {
  for (const v of values) {
    const n = Number(v);
    if (v !== null && v !== undefined && v !== "" && Number.isFinite(n)) return n;
  }
  return undefined;
};

// Profile Insights come from the API as profile.insights = { profileViews: 2400 | { value, change }, ... }
const INSIGHT_DEFS = [
  { key: "profileViews", label: "Profile Views", format: "number" as const },
  { key: "projectInvitations", label: "Project Invitations", format: "number" as const },
  { key: "connectionRequests", label: "Connection Requests", format: "number" as const },
  { key: "portfolioEngagement", label: "Portfolio Engagement", format: "percent" as const },
];

const getInsights = (profile: any, fetched?: unknown): InsightItem[] => {
  const raw = profile?.insights ?? fetched;
  if (!raw || typeof raw !== "object") return [];
  return INSIGHT_DEFS.flatMap((def) => {
    const entry = raw[def.key];
    const value = asCount(entry?.value ?? entry);
    if (value === undefined) return [];
    const change = asCount(entry?.change);
    return [{ ...def, value, change: change ?? null }];
  });
};

const getCompletion = (profile: any, completeness: any) => {
  const backendValue = Number(
    completeness?.percentage ??
      completeness?.completionPercentage ??
      completeness?.completeness ??
      completeness?.completion ??
      completeness?.data?.percentage ??
      completeness?.data?.completionPercentage
  );
  const checks = [
    ["your name", Boolean(profile?.firstName || profile?.lastName)],
    ["a profile photo", Boolean(profile?.avatarUrl)],
    [
      "a primary role",
      Boolean(profile?.role || toList(profile?.primaryRoles).length),
    ],
    ["your location", Boolean(profile?.location)],
    ["an about section", Boolean(profile?.bio)],
    [
      "your skills",
      Boolean(
        toList(profile?.skills).length ||
          toList(profile?.specializations).length
      ),
    ],
    ["your experience", Boolean(profile?.yearsOfExperience)],
    ["your creative philosophy", Boolean(profile?.creativePhilosophy)],
  ] as const;
  const localPercentage = Math.round(
    (checks.filter(([, complete]) => complete).length / checks.length) * 100
  );
  const missing = checks
    .filter(([, complete]) => !complete)
    .map(([label]) => label);
  const backendPercentage = Number.isFinite(backendValue)
    ? Math.min(100, Math.max(0, backendValue))
    : 0;
  const percentage = Math.max(backendPercentage, localPercentage);
  const suggestion = missing.length
    ? `Add ${missing.slice(0, 2).join(" and ")} to improve your profile.`
    : "Your profile is complete and ready for collaborators.";

  return { percentage, suggestion };
};

export default function ProfileOverview() {
  const { user: authUser } = useAuth();
  const searchParams = useSearchParams();
  const queryUserId = searchParams.get("id") || searchParams.get("userId");

  const {
    useCurrentProfile,
    useUserProfile,
    usePortfolio,
    useCompleteness,
    useUpdateProfile,
    useAddPortfolioLink,
    useRemovePortfolioLink,
    useSharedProjects,
    useEndorseSkill,
    useWriteTestimonial,
    useUpdateEndorsement,
    useWithdrawEndorsement,
    useSetEndorsementVisibility,
  } = useProfile();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddLinkOpen, setIsAddLinkOpen] = useState(false);
  const [isEndorseOpen, setIsEndorseOpen] = useState(false);
  const [isTestimonialOpen, setIsTestimonialOpen] = useState(false);
  const [editingEndorsement, setEditingEndorsement] = useState<Endorsement | null>(null);

  const { data: ownProfile, isLoading: isOwnLoading } = useCurrentProfile();

  const targetId =
    queryUserId &&
    queryUserId !== ownProfile?.id &&
    queryUserId !== authUser?.id
      ? queryUserId
      : null;
  const { data: targetProfile, isLoading: isTargetLoading } = useUserProfile(
    targetId || ""
  );

  // Your own profile (from the auth endpoint) has no endorsements or stats, so also read your public
  // profile, which is what everyone else sees: receivedEndorsements and stats come from there.
  const { data: ownPublicProfile } = useUserProfile(!targetId ? ownProfile?.id || "" : "");
  const publicProfile: any = targetId ? targetProfile : ownPublicProfile;

  const profile = targetId ? targetProfile : ownProfile;
  const isLoading = targetId ? isTargetLoading : isOwnLoading;

  const isOwnProfile = !targetId;

  const { data: portfolioData } = usePortfolio(profile?.id || "");
  const { data: completeness } = useCompleteness();
  const { data: insightsData } = useProfileInsights(isOwnProfile);
  useRecordProfileView(profile?.id, isOwnProfile);
  const updateProfile = useUpdateProfile(profile?.id || "");
  const addLink = useAddPortfolioLink(profile?.id || "");
  const removeLink = useRemovePortfolioLink(profile?.id || "");
  const endorseSkill = useEndorseSkill(profile?.id || "");
  const writeTestimonial = useWriteTestimonial(profile?.id || "");
  const updateEndorsement = useUpdateEndorsement(profile?.id || "");
  const withdrawEndorsement = useWithdrawEndorsement(profile?.id || "");
  const setVisibility = useSetEndorsementVisibility(profile?.id || "");

  // Verification: projects the viewer and this person both worked on.
  // Only asked for on someone else's profile.
  const { data: sharedRaw, isLoading: isSharedLoading, isError: isSharedError } = useSharedProjects(
    profile?.id || "",
    !isOwnProfile && Boolean(profile?.id)
  );
  const sharedProjects: SharedProject[] = Array.isArray(sharedRaw) ? sharedRaw : [];
  const endorsements: Endorsement[] = Array.isArray(publicProfile?.receivedEndorsements) ? publicProfile.receivedEndorsements : [];
  // A testimonial needs a COMPLETED shared project the viewer hasn't already written one for.
  // (An endorsement the recipient has hidden isn't returned, so a duplicate attempt is caught by the backend.)
  const writtenFor = new Set(
    endorsements
      .filter((e) => !isSkillEndorsement(e) && authorIdOf(e) && authorIdOf(e) === authUser?.id)
      .map((e) => projectIdOf(e))
      .filter(Boolean)
  );
  const testimonialProjects = sharedProjects.filter((p) => p.canLeaveTestimonial && !writtenFor.has(p.id));

  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
    action?: { label: string; onClick: () => void };
  } | null>(null);

  const showToast = (message: string, tone: "success" | "error", action?: { label: string; onClick: () => void }) => {
    setToast({ message, tone, action });
    setTimeout(() => {
      setToast(null);
    }, action ? 8000 : 4000);
  };

  // Recipient hides an endorsement. It leaves the page straight away, so offer Undo while we still have its id.
  const handleHideEndorsement = async (e: Endorsement) => {
    if (!e.id) return;
    const id = e.id;
    try {
      await setVisibility.mutateAsync({ id, hidden: true });
      showToast("Hidden from your profile.", "success", {
        label: "Undo",
        onClick: () => {
          setToast(null);
          setVisibility.mutate({ id, hidden: false });
        },
      });
    } catch {
      /* the global handler already showed why it failed */
    }
  };

  // Endorser withdraws their own endorsement or testimonial (the section asks "are you sure" first)
  const handleWithdrawEndorsement = async (e: Endorsement) => {
    if (!e.id) return;
    try {
      await withdrawEndorsement.mutateAsync(e.id);
      showToast("Your endorsement was withdrawn.", "success");
    } catch {
      /* the global handler already showed why it failed */
    }
  };

  const handleSaveProfile = async (data: Record<string, unknown>) => {
    if (!isOwnProfile) return;
      await updateProfile.mutateAsync(data);
      showToast("Profile updated successfully.", "success");
  };

  const rawPortfolio = Array.isArray(portfolioData)
    ? portfolioData
    : portfolioData?.projects || portfolioData?.portfolio || [];
  // GET /user/profile/portfolio/:userId returns the user's ProjectCollaborator rows, each with a nested
  // `project` (name, genre, coverImageUrl, status, endDate, ...). Only completed public projects appear.
  const projectItems = rawPortfolio.map((item: any) => {
    const p = item?.project || item;
    return {
      kind: "project" as const,
      id: String(p?.id || item?.projectId || item?.id),
      title: p?.name || p?.title || "Untitled project",
      role: item?.contributionRole || (item?.role === "OWNER" ? "Owner" : undefined) || p?.genre,
      status: p?.status,
      image: p?.coverImageUrl || undefined,
      date: formatMonthYear(p?.endDate || p?.createdAt),
    };
  });
  // External links are plain URLs on the profile (public for everyone). Each card loads its own preview.
  const linkItems = toList(profile?.portfolioLinks)
    .filter((url) => /^https?:\/\//i.test(url))
    .map((url) => ({ kind: "link" as const, id: url, url, title: url }));
  const portfolio = [...projectItems, ...linkItems];
  const completion = getCompletion(profile, completeness);
  const skills = toList(profile?.skills);

  if (isLoading) {
    return (
      <div className="py-20 text-center text-white/50 font-raleway">
        Loading profile…
      </div>
    );
  }

  const displayName = resolveUserName(profile, "User Profile");

  return (
    <div className="w-full flex flex-col gap-8 pt-4 animate-in fade-in duration-300 mt-5 relative">
      {/* Top Action Header */}
      <div className="flex items-center justify-between w-full">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-white/70 hover:text-white transition-colors font-raleway bg-white/5 hover:bg-white/10 px-2.5 py-2.5 sm:px-3 sm:py-3 rounded-full border border-white/5 shrink-0"
        >
          <IoIosArrowBack size={24} />
        </Link>

        <div className="flex-1 min-w-0 px-2 text-center">
          <h1 className="font-semibold text-[18px] sm:text-[28px] lg:text-[38px] leading-tight wrap-break-word">
            {isOwnProfile ? "Profile Overview" : displayName}
          </h1>
        </div>

        {isOwnProfile ? (
         <div className="flex items-center gap-2 shrink-0">
          <button
               type="button"
               onClick={() => setIsEditOpen(true)}
                className="flex items-center gap-2 text-white font-raleway bg-primary-green hover:bg-accent-green-success transition-colors px-3 sm:px-4 py-3 rounded-full border border-primary-green text-sm font-semibold cursor-pointer"
                title="Edit profile"
          >
                        <FiEdit3 size={18} />
                        <span className="hidden sm:inline">Edit profile</span>
                      </button>
          <Link
            href="/profile-settings"
            className="flex items-center gap-2 text-white/70 hover:text-white transition-colors font-raleway bg-white/5 hover:bg-white/10 px-2.5 py-2.5 sm:px-3 sm:py-3 rounded-full border border-white/10"
            title="Account Settings"
          >
            <FiSettings size={24} />
            </Link>
         </div>
        ) : (
          <Link
            href={`/messages?userId=${profile?.id || targetId}&name=${encodeURIComponent(displayName)}&avatar=${encodeURIComponent(profile?.avatarUrl || "")}`}
            className="flex items-center gap-2 text-white font-raleway bg-primary-green hover:bg-accent-green-success transition-colors px-4 py-2.5 shrink-0 rounded-full border border-primary-green text-sm font-semibold shadow-lg cursor-pointer"
          >
            <FiMessageSquare size={18} />
            <span>Message</span>
          </Link>
        )}
      </div>

      {isOwnProfile && completion.percentage < 100 &&  (
        <ProfileCompletion
          percentage={completion.percentage}
          suggestion={completeness?.suggestion || completion.suggestion}
          onEdit={() => setIsEditOpen(true)}
        />
      )}

      {/* 3-Column Layout */}
      <div className="flex flex-col xl:flex-row gap-6 2xl:gap-8 w-full items-stretch">
        {/* Left Column */}
        <div className="flex-1 w-full min-w-0 xl:min-w-75">
          <ProfileLeftColumn
            isOwnProfile={isOwnProfile}
            user={{
              firstName: profile?.firstName || "",
              lastName: profile?.lastName || "",
              displayName: profile?.displayName,
              displayNameMode: profile?.displayNameMode,
              role: profile?.role,
              avatarUrl: profile?.avatarUrl,
              location: profile?.location,
              showLocation: profile?.showLocation,
              bio: profile?.bio,
              skills,
              specializations: toList(profile?.specializations),
              primaryRoles: toList(profile?.primaryRoles),
              identityVerified: Boolean((profile as any)?.identityVerified),
            }}
          />
        </div>

        {/* Middle Column */}
        <div className="flex-[1.2] w-full min-w-0 xl:min-w-[320px]">
          <ProfileMiddleColumn
            bio={profile?.bio}
            yearsOfExperience={profile?.yearsOfExperience}
            creativePhilosophy={profile?.creativePhilosophy}
            portfolio={portfolio}
            isOwnProfile={isOwnProfile}
            onAddLink={() => setIsAddLinkOpen(true)}
            onRemoveLink={(id) => removeLink.mutate(id)}
            removingId={removeLink.isPending ? (removeLink.variables as string) : null}
          />
        </div>

        {/* Right Column */}
        <div className="flex-1 w-full min-w-0 xl:min-w-75">
          <ProfileRightColumn
            isOwnProfile={isOwnProfile}
            role={profile?.role}
            stats={{
              projectsCompleted:
                asCount(publicProfile?.stats?.completedProjects) ??
                projectItems.filter((p: any) => /complete/i.test(p.status || "")).length,
              // "Connections" tile: accepted connections, from the backend's profile stats
              collaborators: asCount(publicProfile?.stats?.connections),
              endorsements: asCount(publicProfile?.stats?.endorsements) ?? endorsements.length,
              skills: skills.length,
            }}
            showInsights={isOwnProfile}
            insights={getInsights(profile, insightsData)}
            socialLinks={toList((profile as any)?.socialLinks)}
          />
        </div>
      </div>

      <TestimonialsSection
        endorsements={endorsements}
        targetName={profile?.firstName || displayName}
        isOwnProfile={isOwnProfile}
        canEndorse={sharedProjects.length > 0}
        canWriteTestimonial={testimonialProjects.length > 0}
        verificationReady={!isSharedLoading && !isSharedError}
        onEndorse={() => setIsEndorseOpen(true)}
        onWriteTestimonial={() => setIsTestimonialOpen(true)}
        viewerId={authUser?.id}
        busyId={
          withdrawEndorsement.isPending
            ? (withdrawEndorsement.variables as string)
            : setVisibility.isPending
              ? (setVisibility.variables as { id: string }).id
              : null
        }
        onEditEndorsement={isOwnProfile ? undefined : (e) => setEditingEndorsement(e)}
        onWithdrawEndorsement={isOwnProfile ? undefined : handleWithdrawEndorsement}
        onHideEndorsement={isOwnProfile ? handleHideEndorsement : undefined}
      />

      {!isOwnProfile && (
        <>
          <EndorseSkillModal
            isOpen={isEndorseOpen}
            onClose={() => setIsEndorseOpen(false)}
            targetName={profile?.firstName || displayName}
            skills={skills}
            projects={sharedProjects}
            onSubmit={(input) => endorseSkill.mutateAsync(input)}
          />
          <TestimonialModal
            isOpen={isTestimonialOpen}
            onClose={() => setIsTestimonialOpen(false)}
            targetName={profile?.firstName || displayName}
            projects={testimonialProjects}
            onSubmit={(input) => writeTestimonial.mutateAsync(input)}
          />
          <EditEndorsementModal
            endorsement={editingEndorsement}
            targetName={profile?.firstName || displayName}
            onClose={() => setEditingEndorsement(null)}
            onSubmit={(id, input) => updateEndorsement.mutateAsync({ id, ...input })}
          />
        </>
      )}

      {isOwnProfile && (
        <ProfileEditModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          profile={profile}
          onSave={handleSaveProfile}
        />
      )}

      {isOwnProfile && (
        <AddPortfolioLinkModal
          isOpen={isAddLinkOpen}
          onClose={() => setIsAddLinkOpen(false)}
          existingUrls={linkItems.map((l) => l.url)}
          maxLinks={MAX_PORTFOLIO_LINKS}
          onSave={(input) => addLink.mutateAsync(input.url)}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-999 flex items-center gap-2.5 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white shadow-2xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-4 border ${
            toast.tone === "success"
              ? "bg-primary-green/20 border-primary-green/50 text-primary-green"
              : "bg-red-500/20 border-red-500/50 text-red-400"
          }`}
        >
          {toast.message}
          {toast.action && (
            <button type="button" onClick={toast.action.onClick} className="ml-2 rounded-full border border-current px-3 py-1 text-xs font-bold hover:bg-white/10">
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

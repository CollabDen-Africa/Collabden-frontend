"use client";

import React from "react";
import { HiCheck, HiX, HiOutlineMail } from "react-icons/hi";
import Avatar from "@/components/ui/Avatar";
import { useProjects } from "@/hooks/projects/useProjects";

/**
 * Pending project invitations (replaces the old PendingInvitesBanner).
 * Renders nothing when there are none, so it sits quietly above the application tracker.
 */
export function ProjectInvitations({ className = "" }: { className?: string }) {
  const { useMyInvites, useRespondToInvite } = useProjects();
  const { data: invites = [], isLoading } = useMyInvites();
  const respond = useRespondToInvite();

  if (isLoading || !Array.isArray(invites) || invites.length === 0) return null;

  const pendingId = respond.isPending ? (respond.variables as any)?.projectId : null;

  return (
    <section className={`flex flex-col w-full ${className}`} aria-label="Project invitations">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-full bg-primary-green/20 text-primary-green theme-light:text-[#2A6014]! flex items-center justify-center shrink-0">
            <HiOutlineMail size={20} />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-foreground">Project invitations</h2>
            <p className="text-sm text-text-muted-theme mt-0.5">
              {invites.length} {invites.length === 1 ? "person has" : "people have"} invited you to collaborate.
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-primary-green/20 border border-primary-green/40 text-primary-green theme-light:text-[#2A6014]! text-xs font-bold whitespace-nowrap">
          {invites.length} pending
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {invites.map((invite: any) => {
          const owner = invite.project?.owner;
          const ownerName = owner?.displayName || owner?.legalName || owner?.email || "Project owner";
          const busy = pendingId === invite.projectId;
          return (
            <div key={invite.id} className="flex flex-col gap-4 p-4 sm:p-5 bg-white/5 border border-white/10 rounded-2xl">
              <div className="flex flex-col gap-2 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[15px] font-bold text-foreground leading-snug break-words">{invite.project?.name}</h3>
                  {invite.project?.genre && (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-text-muted-theme shrink-0">{invite.project.genre}</span>
                  )}
                </div>
                {invite.project?.description && (
                  <p className="text-[13px] text-text-muted-theme line-clamp-2">{invite.project.description}</p>
                )}
                <div className="flex items-center gap-2">
                  <Avatar name={ownerName} src={owner?.avatarUrl || undefined} className="w-6 h-6 text-[10px]" />
                  <span className="text-[12px] text-text-muted-theme truncate">
                    Invited by <strong className="text-foreground font-semibold">{ownerName}</strong>
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ projectId: invite.projectId, action: "ACCEPT" })}
                  className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary-green text-black theme-light:text-white text-[13px] font-semibold cursor-pointer hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green/60"
                >
                  <HiCheck size={16} /> {busy && respond.variables?.action === "ACCEPT" ? "Accepting…" : "Accept"}
                </button>
                <button
                  type="button"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ projectId: invite.projectId, action: "DECLINE" })}
                  className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/5 border border-white/15 text-foreground text-[13px] font-semibold cursor-pointer hover:bg-red-500/10 hover:text-red-400 theme-light:hover:text-[#A31616]! hover:border-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60"
                >
                  <HiX size={16} /> {busy && respond.variables?.action === "DECLINE" ? "Declining…" : "Decline"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

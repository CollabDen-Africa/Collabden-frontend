"use client";

import React, { useMemo, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { HiOutlineLockClosed, HiOutlineGlobeAlt } from "react-icons/hi";
import { FiAward, FiEdit3, FiCheckCircle } from "react-icons/fi";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/hooks/profile/useProfile";
import {
  EndorseSkillModal,
  TestimonialModal,
  isCompletedProject,
} from "@/components/features/profile/EndorsementModals";
import Image from "next/image";

const skillsOf = (u: any): string[] =>
  Array.isArray(u?.skills) ? u.skills.filter((s: unknown): s is string => typeof s === "string") : [];

export default function WorkspaceOverviewPage() {
  const { activeProject, projectDetails, isLoading } = useWorkspace();

  const project = projectDetails || activeProject;

  const teamMembers = useMemo(() => {
    if (!project) return [];
    const list: { id: string; userId: string; name: string; role: string; email: string; avatarUrl?: string; skills: string[] }[] = [];

    if (project.owner) {
      const name = project.owner.displayName || project.owner.legalName || project.owner.email?.split("@")[0] || "Owner";
      list.push({
        id: project.owner.id,
        userId: project.owner.id,
        skills: skillsOf(project.owner),
        name,
        role: "Project Owner",
        email: project.owner.email,
        avatarUrl: project.owner.avatarUrl || undefined,
      });
    }

    if (project.collaborators) {
      project.collaborators.forEach((c) => {
        if (c.user && c.user.id !== project.owner?.id) {
          const name = c.user.displayName || c.user.legalName || c.user.email?.split("@")[0] || "Collaborator";
          list.push({
            id: c.id,
            userId: c.user.id,
            skills: skillsOf(c.user),
            name,
            role: c.role || "Collaborator",
            email: c.user.email,
            avatarUrl: c.user.avatarUrl || undefined,
          });
        }
      });
    }

    return list;
  }, [project]);

  // --- Endorsements & testimonials -------------------------------------------------
  // Everyone listed here is a member of this project, so working together is already
  // established; the backend still checks it again when the request is sent.
  const { user } = useAuth();
  const { useEndorseSkill, useWriteTestimonial } = useProfile();
  const [endorseTarget, setEndorseTarget] = useState<(typeof teamMembers)[number] | null>(null);
  const [testimonialTarget, setTestimonialTarget] = useState<(typeof teamMembers)[number] | null>(null);
  const endorseSkill = useEndorseSkill(endorseTarget?.userId || "");
  const writeTestimonial = useWriteTestimonial(testimonialTarget?.userId || "");

  const projectDone = isCompletedProject(project as any);
  const iAmMember = Boolean(user?.id && teamMembers.some((m) => m.userId === user.id));
  const sharedProject = project ? [{ id: project.id, name: project.name, status: project.status }] : [];

  if (isLoading && !project) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-white/20 border-t-primary-green rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-white/60">
        <p className="text-[16px] font-sans font-medium">No project selected.</p>
      </div>
    );
  }

  const isPrivate = (project.visibility || "PRIVATE") === "PRIVATE";
  const formattedDate = project.startDate
    ? new Date(project.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "Recently";
  const formattedEndDate = project.endDate
    ? new Date(project.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;
  const statusStr = project.status || "ACTIVE";
  const statusFormatted = statusStr.charAt(0) + statusStr.slice(1).toLowerCase();

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">

      {/* Cover Image Banner */}
      {project.coverImageUrl && (
        <div className="w-full h-50 md:h-120 rounded-[30px] overflow-hidden relative border border-white/10 shadow-lg shrink-0">
          <Image 
            src={project.coverImageUrl} 
            alt={`${project.name} Cover`} 
            fill 
            className="object-cover"
          />
        </div>
      )}
      
      {/* Project Summary Card */}
      <section className="w-full bg-glass-bg border border-glass-border rounded-[30px] p-8 lg:p-[40px_32px] flex flex-col gap-4">
        <h2 className="font-sans font-bold text-[18px] text-white">Project Summary</h2>
        <p className="font-sans font-medium text-[16px] leading-[1.4] text-white/60 max-w-275">
          {project.description || "No project description provided."}
        </p>
        
        {/* Metadata Row */}
        <div className="flex flex-wrap items-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-white/60" />
            <span className="font-sans font-medium text-[13px] text-white/60">Started {formattedDate}</span>
          </div>

          {formattedEndDate && (
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-primary-green" />
                <span className="font-sans font-medium text-[13px] text-white/60">Due {formattedEndDate}</span>
            </div>
          )}
          
          {/* Visibility Pill */}
          <div className="flex items-center gap-1.5 bg-primary-green/10 border border-primary-green rounded-full px-3 py-1.5">
            {isPrivate ? (
              <HiOutlineLockClosed size={12} className="text-white" />
            ) : (
              <HiOutlineGlobeAlt size={12} className="text-white" />
            )}
            <span className="font-sans font-medium text-[10px] text-white">
              {isPrivate ? "Private" : "Public"}
            </span>
          </div>

          {/* Genre */}
          {project.genre && (
            <div className="flex flex-col ml-2 sm:ml-4">
              <span className="font-sans font-semibold text-[16px] text-white">Genre</span>
              <span className="font-sans font-medium text-[16px] text-white/60">{project.genre}</span>
            </div>
          )}

          {/* Status */}
          <div className="flex flex-col ml-2 sm:ml-4">
            <span className="font-sans font-semibold text-[16px] text-white mb-1">Status</span>
            <div className="bg-white/10 rounded-full px-3 py-1 flex items-center justify-center">
              <span className="font-sans font-medium text-[10px] text-[#11EA9B]">
                {statusFormatted}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Open Roles Card (For Marketplace) */}
      {(project.requiredRoles && project.requiredRoles.length > 0) && (
        <section className="w-full bg-glass-bg rounded-[30px] p-8 lg:p-[40px_32px] flex flex-col gap-4 border border-primary-green/20">
          <h2 className="font-sans font-bold text-[18px] text-white">Open Roles</h2>
          <p className="font-sans font-medium text-[14px] text-white/60">
            This project is actively looking for collaborators to fill these positions:
          </p>
          <div className="flex flex-wrap gap-3 mt-2">
            {project.requiredRoles.map((role: string) => (
              <span key={role} className="px-4 py-2 bg-primary-green/10 border border-primary-green/30 text-primary-green font-medium text-[14px] rounded-full">
                  {role}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Team Members Card */}
      <section className="w-full bg-glass-bg border border-glass-border rounded-[30px] p-8 lg:p-[40px_32px] flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="font-sans font-bold text-[18px] text-white">Team Members</h2>
          <span className="font-sans font-medium text-[13px] text-primary-green/60">
            {teamMembers.length} Collaborator{teamMembers.length !== 1 ? "s" : ""}
          </span>
        </div>

        {projectDone && iAmMember && (
          <div className="flex items-start gap-3 rounded-2xl border border-primary-green/30 bg-primary-green/10 px-4 py-3">
            <FiCheckCircle className="text-primary-green shrink-0 mt-0.5" size={16} />
            <p className="font-sans text-[13px] text-white/80 leading-5">
              This project is completed. You can now write a testimonial for the people you worked with.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-6">
          {teamMembers.length > 0 ? (
            teamMembers.map((member) => (
              <div key={member.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-glass-border/50 pb-4 last:border-0 last:pb-0">
                
                {/* Avatar & Name */}
                <div className="flex items-center gap-4 min-w-50">
                  <Avatar name={member.name} src={member.avatarUrl} className="w-9.75 h-9.75" />
                  <span className="font-sans font-bold text-[16px] text-white">{member.name}</span>
                </div>

                {/* Role */}
                <div className="flex-1 md:ml-12">
                  <span className="font-sans font-medium text-[14px] text-white/60">{member.role}</span>
                </div>

                {/* Email */}
                <div className="flex-1 text-right">
                  <a href={`mailto:${member.email}`} className="font-sans font-medium text-[14px] text-white/60 underline hover:text-white transition-colors">
                    {member.email}
                  </a>
                </div>

                {/* Endorse / testimonial: other members only */}
                {iAmMember && member.userId !== user?.id && (
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    <button type="button" onClick={() => setEndorseTarget(member)}
                      className="flex items-center gap-1.5 h-9 rounded-full border border-white/10 bg-white/5 px-3.5 text-[12px] font-semibold text-white hover:bg-white/10 transition-colors">
                      <FiAward size={13} /> Endorse
                    </button>
                    {projectDone && (
                      <button type="button" onClick={() => setTestimonialTarget(member)}
                        className="flex items-center gap-1.5 h-9 rounded-full bg-primary-green px-3.5 text-[12px] font-semibold text-white hover:brightness-110 transition-all">
                        <FiEdit3 size={13} /> Write testimonial
                      </button>
                    )}
                  </div>
                )}

              </div>
            ))
          ) : (
            <p className="font-sans font-medium text-[14px] text-white/40">No team members assigned yet.</p>
          )}
        </div>
      </section>

      <EndorseSkillModal
        isOpen={Boolean(endorseTarget)}
        onClose={() => setEndorseTarget(null)}
        targetName={endorseTarget?.name || ""}
        targetId={endorseTarget?.userId}
        skills={endorseTarget?.skills?.length ? endorseTarget.skills: undefined}
        projects={sharedProject}
        onSubmit={(input) => endorseSkill.mutateAsync(input)}
      />
      <TestimonialModal
        isOpen={Boolean(testimonialTarget)}
        onClose={() => setTestimonialTarget(null)}
        targetName={testimonialTarget?.name || ""}
        projects={projectDone ? sharedProject : []}
        onSubmit={(input) => writeTestimonial.mutateAsync(input)}
      />
    </div>
  );
}
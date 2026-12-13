import Image from 'next/image';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import VerifiedBadge from '@/components/ui/VerifiedBadge';
import DeadlineBadge from './DeadlineBadge';
import { projectDeadlineInfo } from '@/lib/deadline';
import ShareButton from './ShareButton';
import { buildProjectShareUrl } from '@/lib/share';

export const ProjectGridCard = ({ project, onApply, onView }: { project: any, onApply: () => void, onView?: () => void }) => {
  const deadline = projectDeadlineInfo(project);
  const genres: string[] = project.genres || [];
  return (
    <div 
      onClick={onView} 
      className="flex flex-col bg-card-glass-bg border border-border-muted/30 hover:border-white/40 rounded-2xl overflow-hidden w-full cursor-pointer transition-all"
    >
      {/* Card Header Image */}
      <div className="relative h-40 w-full bg-card-bg-alt/15 shrink-0">
              {project.coverImageUrl && (
                <Image 
                  src={project.coverImageUrl} 
                  alt={project.title} 
                  fill 
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover" 
                />
              )}
        <div className="absolute inset-0 bg-linear-to-t from-card-bg-alt/55 to-transparent z-10" />
        <div className="absolute top-3 left-2 z-20 flex flex-wrap gap-1 max-w-[55%]">
          {genres.slice(0, 2).map((genre) => (
            <div key={genre} className="bg-glass-bg text-text-muted text-[10px] px-2 py-0.5 rounded-full">
              {genre}
            </div>
          ))}
          {genres.length > 2 && (
            <div title={genres.slice(2).join(', ')} className="bg-glass-bg text-text-muted text-[10px] px-2 py-0.5 rounded-full">
              +{genres.length - 2}
            </div>
          )}
        </div>
        <DeadlineBadge info={deadline} className="absolute top-3 right-3 z-20" />
      </div>

      {/* Card Body */}
      <div className="flex flex-col p-4">
        <div className="flex justify-between items-start gap-2">
          <h3 className="text-[14px] font-bold text-white truncate hover:underline min-w-0">{project.title}</h3>
        </div>

        <div className="flex justify-between items-center mt-2">
          <div className="flex items-center gap-1.5">
            <Avatar
              name={project.authorName}
              className="w-7 h-7 bg-accent-blue text-[10px]" />
            <span className="text-[12px] font-medium text-text-muted">{project.authorName}</span>
            {project.authorVerified && (
              <VerifiedBadge size={14} />
            )}
          </div>
          <span className="text-[10px] text-white/30">{project.postedAt}</span>
        </div>

        <p className="text-xs text-text-muted mt-3 line-clamp-2">{project.description}</p>

        {/* Roles */}
        <div className="flex flex-wrap gap-1 mt-3">
          {project.roles?.map((role: string) => (
             <div key={role} className="bg-primary-blue text-accent-soft-blue text-[10px] rounded-md px-2 py-1">
               {role}
             </div>
          ))}
        </div>

        {/* Stats Row */}
        <div className="flex justify-between border-y border-border-muted/30 py-3 mt-4 px-2">
          <div className="flex flex-col">
            <span className="text-[9px] font-semibold text-white/30 uppercase">Duration</span>
            <span className="text-[11px] font-semibold text-text-muted mt-1">{project.duration}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-semibold text-white/30 uppercase">Deadline</span>
            <span className="text-[11px] font-semibold text-text-muted mt-1">{project.deadline}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-semibold text-white/30 uppercase">Applicants</span>
            <span className="text-[11px] font-semibold text-text-muted mt-1">{project.applicants}</span>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-3 mt-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-white/30">Compensation</span>
            <span className="text-[13px] font-bold text-white">{project.compensation}</span>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <div className="bg-primary-blue text-accent-soft-blue text-[10px] px-2 py-1 rounded-md">
              {project.openRolesCount} open
            </div>
            {/* Everyone gets an explicit View button; Apply / Applied sits next to it for non-owners */}
            <Button
              onClick={(e) => { e.stopPropagation(); onView?.(); }}
              size="sm"
              variant="secondary"
              className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-full px-4 py-2 border border-white/20 transition-colors">
              View
            </Button>
            {!project.isOwner && (project.hasPendingApplication ? (
              <Button
                size="sm"
                disabled
                className="bg-amber-500/20 text-amber-300 theme-light:text-[#7A4F00]! border border-amber-500/30 text-xs font-semibold rounded-full px-4 py-2 cursor-default opacity-100">
                Applied
              </Button>
            ) : (
              <Button
                onClick={(e) => { e.stopPropagation(); onApply(); }}
                size="sm"
                className="text-white text-xs font-semibold rounded-full px-5 py-2">
                Apply
              </Button>
            ))}
            <ShareButton
              target={{
                title: project.title,
                text: `Check out "${project.title}" on CollabDen`,
                url: buildProjectShareUrl(project.id),
              }}
              className="w-8 h-8 border border-white/15 hover:border-white/30 hover:bg-white/10 rounded-full shrink-0"
              iconClassName="text-text-muted-theme"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

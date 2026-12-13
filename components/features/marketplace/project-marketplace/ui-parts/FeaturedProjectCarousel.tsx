import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import VerifiedBadge from '@/components/ui/VerifiedBadge';
import { projectDeadlineInfo } from '@/lib/deadline';
import Button from '@/components/ui/Button';

export const FeaturedCarousel = ({
  featuredProjects = [],
  onView,
}: {
  featuredProjects?: any[];
  /** Open the project summary (the marketplace passes its modal here). Without it we fall back to the workspace. */
  onView?: (project: any) => void;
}) => {
  const router = useRouter();
  const projects = featuredProjects;
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  if (projects.length === 0) return null;
  
    const nextSlide = () => {
      setCurrentIndex((prev) => (prev === projects.length - 1 ? 0 : prev + 1));
    };
  
    const prevSlide = () => {
      setCurrentIndex((prev) => (prev === 0 ? projects.length - 1 : prev - 1));
    };
  
    const project = projects[currentIndex];
    const deadline = projectDeadlineInfo(project);

    const openProject = () => {
      if (!project) return;
      if (onView) onView(project);
      else if (project.id) router.push(`/workspace?projectId=${project.id}`);
    };

    // Swipe left/right on touch screens (phones, tablets)
    const onTouchStart = (e: React.TouchEvent) => {
      const t = e.touches[0];
      touchStart.current = { x: t.clientX, y: t.clientY };
      swipedRef.current = false;
    };
    const onTouchEnd = (e: React.TouchEvent) => {
      const s = touchStart.current;
      touchStart.current = null;
      if (!s || projects.length < 2) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        swipedRef.current = true; // don't let the tap handler open the project
        if (dx < 0) nextSlide();
        else prevSlide();
      }
    };

  return (
    <div className="flex flex-col items-start mt-7 mb-7 w-full h-full">
      
      {/* Header Row */}
      <div className="flex justify-between items-center w-full">
        {/* Title & Subtitle */}
        <div className="flex flex-col">
          <h2 className="text-[15.94px] font-bold text-white leading-6 m-0">
            Featured Projects
          </h2>
          <p className="pt-[2.81px] text-[12.19px] font-normal text-white/60 leading-4.5 m-0">
            Hand-picked high-quality opportunities
          </p>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center gap-[7.5px] h-[29.96px]">
          {/* Pagination Indicators */}
          <div className="flex items-center pr-[7.5px] gap-[5.63px] h-[5.59px]" aria-hidden="true">
                      {projects.map((_, idx) => (
                        <div 
                          key={idx}
                          className={`h-[5.59px] rounded-[92.85px] transition-all duration-300 ${
                            currentIndex === idx ? 'w-[22.47px] bg-accent-blue' : 'w-[7.49px] bg-white/20'
                          }`} 
                        />
                      ))}
                    </div>

          {/* Arrow Buttons */}
          <button
            onClick={prevSlide}
            aria-label="Previous project"
            className="w-[29.96px] h-[29.96px] bg-glass-bg hover:bg-white/20 transition-colors border border-border-muted/30 rounded-[14.98px] flex justify-center items-center shrink-0"
                      >
                        <HiOutlineChevronLeft className="w-[14.06px] h-[14.06px] text-white/50 hover:text-white" />
                      </button>
                      <button 
                        onClick={nextSlide}
                        aria-label="Next project"
                        className="w-[29.96px] h-[29.96px] bg-glass-bg hover:bg-white/20 transition-colors border border-border-muted/30 rounded-[14.98px] flex justify-center items-center shrink-0"
                      >
                        <HiOutlineChevronRight className="w-[14.06px] h-[14.06px] text-white/50 hover:text-white" />
                      </button>
                    </div>
                  </div>

      {/* Carousel Card Container */}
      <div className="flex flex-col items-start pt-4 w-full h-full lg:h-80">
        <div 
          onClick={() => {
            if (swipedRef.current) { swipedRef.current = false; return; }
            openProject();
          }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="touch-pan-y flex flex-col lg:flex-row w-full h-full bg-card-glass-bg border border-border-muted/35 hover:border-white/40 transition-colors rounded-2xl box-border overflow-hidden cursor-pointer"
        >
          
          {/* Left Image Section */}
          <div className="relative w-full lg:max-w-80 h-full shrink-0 isolate">
            <div 
              className="w-full h-[218.14px] lg:h-full bg-white/20 bg-cover bg-center"
              style={{ backgroundImage: project.coverImageUrl ? `url(${project.coverImageUrl})` : 'none' }}
            />
            {/* Gradient Overlay */}
            <div className="absolute top-0 left-0 w-full h-full bg-linear-to-r from-black/20 to-transparent via-black/10 z-1" />
            
            {/* Badge */}
            <div className="absolute top-[11.23px] left-[11.24px] z-2">
              <div className="bg-glass-bg rounded-full w-full h-6 flex items-center justify-center relative px-3">
                <span className="text-[11.26px] font-semibold text-text-muted leading-4.25">
                  {project.badge}
                </span>
              </div>
            </div>
          </div>

          {/* Right Content Section */}
          <div className="flex flex-col justify-between items-start px-6 py-6 w-full h-full">
            
            {/* Top Half */}
            <div className="flex flex-col w-full">
              <div className="flex justify-between items-start">
                
                {/* Title & Author */}
                <div className="flex flex-col">
                  <h3 className="text-[18.76px] font-bold text-white leading-5.75 m-0">
                    {project.title}
                  </h3>
                  <div className="flex items-center pt-2 gap-[7.5px] h-[33.72px]">
                    <div className="flex justify-center items-center w-7 h-7 bg-accent-blue rounded-full text-[10.32px] font-bold text-white shrink-0">
                      {project.authorInitials}
                    </div>
                    <span className="text-[12.19px] font-medium text-text-muted leading-4.5">
                      {project.authorName}
                    </span>
                    {project.authorVerified && <VerifiedBadge size={14} />}
                  </div>
                </div>

              </div>

              {/* Description */}
              <div className="flex flex-col items-start py-5 w-full">
                <p className="text-[12.19px] font-normal text-text-muted leading-5 m-0 w-full line-clamp-1">
                  {project.description}
                </p>
              </div>
            </div>

            {/* Bottom Half */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 w-full">
              
              {/* Stats Block */}
             <div className="grid grid-cols-2 gap-y-4 gap-x-6 sm:flex sm:flex-wrap items-center sm:items-start sm:gap-6 w-full sm:w-auto sm:mb-1.5">
                
                <div className="flex flex-col">
                  <span className="text-[9.38px] font-semibold text-white/[0.28] tracking-[0.47px] uppercase leading-3.5">
                    Timeline
                  </span>
                  <span className="pt-1 text-[12.19px] font-semibold text-white leading-4.5">
                    {project.timeline}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[9.38px] font-semibold text-white/[0.28] tracking-[0.47px] uppercase leading-3.5">
                    Deadline
                  </span>
                  <span
                    title={deadline.label || undefined}
                    className={`pt-1 text-[12.19px] font-semibold leading-4.5 ${
                      deadline.state === "overdue" ? "text-accent-red" : deadline.state === "soon" ? "text-accent-yellow" : "text-white"
                    }`}
                  >
                    {project.deadline}
                    {deadline.state === "overdue" && <span className="block text-[10px] font-bold uppercase">Overdue</span>}
                    {deadline.state === "soon" && <span className="block text-[10px] font-bold uppercase">Soon</span>}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[9.38px] font-semibold text-white/[0.28] tracking-[0.47px] uppercase leading-3.5">
                    Compensation
                  </span>
                  <span className="pt-1 text-[12.19px] font-semibold text-white leading-4.5">
                    {project.compensation}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[9.38px] font-semibold text-white/[0.28] tracking-[0.47px] uppercase leading-3.5">
                    Open Roles
                  </span>
                  <span className="pt-[2.81px] text-[12.19px] font-semibold text-secondary-blue leading-4.5">
                    {project.openRoles}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[9.38px] font-semibold text-white/[0.28] tracking-[0.47px] uppercase leading-3.5">
                    Applicants
                  </span>
                  <span className="pt-1 text-[12.19px] font-semibold text-white leading-4.5">
                    {project.applicants}
                  </span>
                </div>

              </div>

              {/* View Project Button */}
              <Button
                onClick={(e) => { e.stopPropagation(); openProject(); }}
                className="flex flex-col justify-center items-center py-3 h-10 w-full sm:w-auto whitespace-nowrap shrink-0 hover:bg-primary-blue/90 transition-colors cursor-pointer">
                <span className="text-[12.19px] font-semibold text-white leading-4.5 text-center">
                  View Project
                </span>
              </Button>

            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

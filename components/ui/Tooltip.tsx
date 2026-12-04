"use client";
import React, { useEffect, useRef } from 'react';

export interface OnboardingTooltipProps {
  step: number;
  totalSteps?: number;
  title: string;
  description: string;
  onSkip: () => void;
  onNext: () => void;
  nextLabel?: string;
  direction?: 'right-of' | 'above' | 'left-of' | 'none'; 
  mobileDirection?: 'bottom' | 'top'; 
  arrowOffset?: string;
  showArrow?: boolean;
  isLastStep?: boolean;
  /**
   * Breakpoint where 'right-of' / 'left-of' switch from sitting below/above the anchor to sitting
   * beside it. Use 'xl' when the anchor is full-width below xl (e.g. the dashboard header), so the
   * tooltip isn't pushed off-screen on 1024-1279px screens. Default 'lg'.
   */
  sideFrom?: 'lg' | 'xl';
}

export default function OnboardingTooltip({
  step,
  totalSteps = 6,
  title,
  description,
  onSkip,
  onNext,
  nextLabel = "Next",
  direction = 'right-of',
  mobileDirection = 'bottom', 
  arrowOffset,
  showArrow = true,
  isLastStep = false,
  sideFrom = 'lg'
}: OnboardingTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Jump to each step: bring the tooltip into view when its step starts. Waits for the mobile
  // drawer / layout to settle, and skips tooltips inside fixed containers (the drawer, the
  // desktop sidebar) because those are always on screen.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        if (getComputedStyle(n).position === 'fixed') return;
      }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center', inline: 'nearest' });
    }, 400);
    return () => window.clearTimeout(t);
  }, [step]);

  const xl = sideFrom === 'xl';
  const isAbove = direction === 'above';
  const isLeft = direction === 'left-of';
  const isRight = direction === 'right-of';
  
  return (
    // 220px on mobile to fit inside the Sidebar drawer
    <div ref={ref} data-tour-step={step} className={`z-[100] w-[220px] sm:w-[320px] xl:w-[374px] animate-in fade-in zoom-in-95 duration-500
      ${direction === 'none' ? 'relative mx-auto' : 'absolute'}
      
      ${/* ABOVE: Stays above on both mobile & desktop */ ''}
      ${isAbove ? 'bottom-[calc(100%+15px)] right-0' : ''}
      
      ${/* RIGHT-OF: Desktop sits right and vertically centers itself */ ''}
      ${isRight ? (xl ? 'xl:left-[calc(100%+20px)] xl:top-18 xl:-translate-y-1/2' : 'lg:left-[calc(100%+20px)] lg:top-18 lg:-translate-y-1/2') : ''}
      ${/* RIGHT-OF: Mobile Logic */ ''}
      ${isRight && mobileDirection === 'bottom' ? (xl ? 'max-xl:top-[calc(100%+15px)] max-xl:left-0' : 'max-lg:top-[calc(100%+15px)] max-lg:left-0') : ''}
      ${isRight && mobileDirection === 'top' ? (xl ? 'max-xl:bottom-[calc(100%+15px)] max-xl:left-0' : 'max-lg:bottom-[calc(100%+15px)] max-lg:left-0') : ''}
      
      ${/* LEFT-OF: Desktop sits left and vertically centers itself */ ''}
      ${isLeft ? (xl ? 'xl:right-[calc(100%+20px)] xl:top-1/2 xl:-translate-y-1/2' : 'lg:right-[calc(100%+20px)] lg:top-1/2 lg:-translate-y-1/2') : ''}
      ${/* LEFT-OF: Mobile Logic */ ''}
      ${isLeft && mobileDirection === 'bottom' ? (xl ? 'max-xl:top-[calc(100%+15px)] max-xl:right-0' : 'max-lg:top-[calc(100%+15px)] max-lg:right-0') : ''}
      ${isLeft && mobileDirection === 'top' ? (xl ? 'max-xl:bottom-[calc(100%+15px)] max-xl:right-0' : 'max-lg:bottom-[calc(100%+15px)] max-lg:right-0') : ''}
    `}>
      <div className="relative bg-black/90 backdrop-blur-xl border-[0.5px] border-primary-green rounded-[30px] p-[16px] sm:p-[26px] flex flex-col items-center gap-[16px] sm:gap-[24px] shadow-[0_10px_40px_rgba(0,0,0,0.5)]">
        
        {/* MOBILE ARROWS */}
        {showArrow && direction !== 'none' && (
          <div 
            className={`${xl ? 'xl:hidden' : 'lg:hidden'} absolute w-[16px] h-[16px] bg-[#1a1a1a] border-primary-green transform rotate-45
              ${(isAbove || mobileDirection === 'top') ? 'border-r-[0.5px] border-b-[0.5px] -bottom-[8px]' : 'border-l-[0.5px] border-t-[0.5px] -top-[8px]'}
              ${(isRight || isAbove) ? 'left-[30px]' : ''}
              ${isLeft ? 'right-[30px]' : ''}
            `} 
          />
        )}

        {/* DESKTOP ARROWS */}
        {showArrow && direction !== 'none' && (
          <div 
            className={`${xl ? 'hidden xl:block' : 'hidden lg:block'} absolute w-[16px] h-[16px] bg-[#1a1a1a] border-primary-green transform
              ${isAbove ? 'border-r-[0.5px] border-b-[0.5px] rotate-45 -bottom-[8px]' : ''}
              ${isLeft ? 'border-r-[0.5px] border-t-[0.5px] rotate-45 -right-[8px]' : ''}
              ${isRight ? 'border-l-[0.5px] border-t-[0.5px] -rotate-45 -left-[8px]' : ''}
            `} 
            style={{ 
              [isAbove ? 'right' : 'top']: arrowOffset || '50%',
              ...(isRight || isLeft ? { marginTop: '-8px' } : {}) 
            }}
          />
        )}

        <div className="flex flex-col items-center gap-[6px] w-full text-center">
          <h3 className="font-sans font-semibold text-[16px] sm:text-[20px] text-foreground leading-tight">{title}</h3>
          <p className="font-sans font-medium text-[13px] sm:text-[15px] text-foreground/60 max-w-[280px]">
            {description}
          </p>
        </div>

        <div className={`flex items-center w-full mt-[4px] ${isLastStep ? 'justify-center' : 'justify-between'}`}>
          {!isLastStep && (
            <span className="font-sans font-normal text-[12px] sm:text-[14px] text-foreground">{step}/{totalSteps}</span>
          )}

          <div className={`flex items-center ${isLastStep ? 'w-full flex justify-center' : 'gap-[12px] sm:gap-[24px]'}`}>
            {!isLastStep && (
              <button onClick={onSkip} className="text-primary-green font-semibold text-[12px] sm:text-[14px] hover:opacity-80 transition-opacity">
                Skip
              </button>
            )}
            <button 
              onClick={onNext} 
              className={`bg-primary-green text-white rounded-[20px] font-semibold text-[12px] sm:text-[14px] shadow-btn-primary hover:scale-105 transition-transform
                ${isLastStep ? 'w-[131px] h-[32px]' : 'px-[16px] py-[8px]'}
              `}
            >
              {nextLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
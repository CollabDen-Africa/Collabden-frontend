"use client";

import React, { useState, useEffect, useRef } from "react";
import NotificationBell from "../ui/Notifications";
import OnboardingTooltip from "../ui/Tooltip";
import { usePathname, useRouter } from "next/navigation";
import { FiSearch, FiX, FiArrowRight } from "react-icons/fi";
import ProfileMenu from "../ui/ProfileMenu";
import { CurrentPlanPill } from "@/components/features/subscription/CurrentPlan";


export interface UserProfile {
  firstName: string;
  lastName: string;
  role: string;
  avatarUrl?: string | null;
  email?: string;
}

export default function DashboardHeader({
  user,
  currentStep,
  setStep,
  onSkip,
  isMobileMenuOpen = false,
}: {
  user?: UserProfile;
  currentStep?: number;
  setStep?: (s: number) => void;
  onSkip?: () => void;
  isMobileMenuOpen?: boolean;
}) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isMainDashboard = pathname === "/dashboard";
  const isMessagesPage = pathname === "/messages";
  const greetingName = user?.firstName || user?.email?.split("@")[0] || "there";

  useEffect(() => {
    if (currentStep === 5) {
      setIsNotifOpen(true);
    } else {
      setIsNotifOpen(false);
    }
  }, [currentStep]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        if (currentStep !== 5) {
          setIsNotifOpen(false);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [currentStep]);

  // Press "/" anywhere on the dashboard to jump into the search bar
  useEffect(() => {
    if (!isMainDashboard) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isMainDashboard]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header
      className={`w-full shrink-0 ${isMainDashboard ? "pt-5 lg:pt-14.5 pb-5 lg:pb-10" : isMessagesPage ? "pt-2 lg:pt-3.5 pb-0" : "pt-5 lg:pt-14.5 pb-5 lg:pb-10"}`}
    >
      <div
        className={`w-full lg:max-w-230 xl:max-w-300 mx-auto flex flex-col ${isMessagesPage ? "gap-0" : "gap-6 lg:gap-8.5"}`}
      >
        <div
          className={`w-full flex flex-col-reverse xl:flex-row justify-between ${isMessagesPage ? "items-center" : "items-start"} gap-6 lg:gap-10 2xl:gap-17.5`}
        >
          {isMainDashboard ? (
            <div className="relative flex-1 flex flex-col gap-1.5 w-full xl:max-w-max">
              <h1 className="text-foreground text-[26px] lg:text-[32px] font-semibold font-sans leading-tight wrap-break-word">
                Welcome back, {greetingName}!
              </h1>
              <p className="text-foreground/60 text-[14px] lg:text-[16px] font-medium font-sans wrap-break-word">
                Here’s what’s happening with your projects today
              </p>

              {currentStep === 1 && (
                <OnboardingTooltip
                  step={1}
                  title="Welcome to CollabDen"
                  description="Let’s take a quick look at how you can manage your projects and collaborate with ease"
                  onNext={() => setStep?.(2)}
                  onSkip={() => onSkip?.()}
                  nextLabel="Start tour"
                  direction="right-of"
                  sideFrom="xl"
                  arrowOffset="30px"
                />
              )}
            </div>
          ) : (
            // Empty placeholder
            <div className="flex-1 hidden lg:block" />
          )}

          <div className="w-full xl:w-103.25 flex shrink-0 justify-end">
            <div
              className={`relative flex items-center gap-4 md:gap-6 ${isMessagesPage ? "mt-0" : "mt-1"}`}
            >
              {/* Notification Bell Area - Anchor for Step 5 */}
              <div
                ref={notifRef}
                className={`transition-all duration-300 ${currentStep === 5 ? "relative z-90" : ""} ${isMobileMenuOpen && currentStep !== 5 ? "opacity-50 pointer-events-none" : ""}`}
              >
                <NotificationBell
                  isOpenExternally={isNotifOpen}
                  onToggle={() => setIsNotifOpen(!isNotifOpen)}
                  currentStep={currentStep}
                  setStep={setStep}
                  onSkip={onSkip}
                />
              </div>

              {user && <CurrentPlanPill />}

              <div className="flex items-center gap-3 lg:gap-4 cursor-pointer relative z-50">
                {user && <ProfileMenu user={user} />}
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar - Conditionally Rendered */}
        {isMainDashboard && (
          <div className="w-full flex">
            <div className="w-full xl:max-w-177.75">
              <form
                onSubmit={handleSearch}
                role="search"
                onClick={() => searchInputRef.current?.focus()}
                className="group flex items-center gap-2.5 bg-black/20 w-full h-13 pl-5 lg:pl-6.25 pr-2.5 lg:pr-3 rounded-[50px] border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)] cursor-text transition-all duration-200 hover:border-primary-green/50 hover:bg-black/30 focus-within:border-primary-green focus-within:ring-4 focus-within:ring-primary-green/15 backdrop-blur-md"
              >
                <button type="submit" aria-label="Search" className="shrink-0 outline-none cursor-pointer">
                  <FiSearch
                    className="text-text-muted-theme group-hover:text-primary-green group-focus-within:text-primary-green transition-colors"
                    size={18}
                    strokeWidth={2.5}
                  />
                </button>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setSearchQuery("");
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="Search projects, collaborators..."
                  aria-label="Search projects, collaborators and more"
                  className="bg-transparent border-none outline-none text-foreground text-[14px] placeholder:text-text-muted-theme w-full font-medium font-sans min-w-0"
                />
                {searchQuery ? (
                  <>
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSearchQuery("");
                        searchInputRef.current?.focus();
                      }}
                      className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-text-muted-theme hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <FiX size={15} />
                    </button>
                    <button
                      type="submit"
                      aria-label="Run search"
                      className="shrink-0 h-8.5 px-3.5 rounded-full bg-primary-green text-white flex items-center gap-1.5 text-xs font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                    >
                      <span className="hidden sm:inline">Search</span>
                      <FiArrowRight size={14} />
                    </button>
                  </>
                ) : (
                  <kbd
                    aria-hidden="true"
                    className="hidden md:flex shrink-0 items-center justify-center h-6 min-w-6 px-1.5 mr-2 rounded-md border border-white/15 bg-white/5 text-[11px] font-semibold text-text-muted-theme group-focus-within:opacity-0 transition-opacity"
                  >
                    /
                  </kbd>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

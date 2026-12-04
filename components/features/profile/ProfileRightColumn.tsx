"use client";
import type { IconType } from "react-icons";
import { FiBriefcase, FiUsers, FiAward, FiStar, FiEye, FiFolder, FiUserPlus, FiMail, FiTrendingUp } from "react-icons/fi";
import SocialLinksSection from "./SocialLinksSection";

export interface ProfileStats {
  projectsCompleted?: number;
  collaborators?: number;
  endorsements?: number;
  skills?: number;
}

/** One analytics tile. `change` is the trend badge, e.g. 18 renders "+18%". */
export interface InsightItem {
  key: string;
  label: string;
  value: number | string;
  change?: number | null;
  format?: "number" | "percent";
}

const fmt = (n: number | string, format: "number" | "percent" = "number") => {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n);
  if (format === "percent") return `${Math.round(num)}%`;
  return num >= 1000 ? `${(num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(num);
};

const INSIGHT_ICONS: Record<string, IconType> = {
  profileViews: FiEye,
  projectInvitations: FiFolder,
  connectionRequests: FiUserPlus,
  portfolioEngagement: FiMail,
};

export default function ProfileRightColumn({
  stats = {},
  insights = [],
  socialLinks = [],
  showInsights = false,
  isOwnProfile = false,
  role,
}: {
  stats?: ProfileStats;
  insights?: InsightItem[];
  socialLinks?: string[];
  /** Insights are private analytics: only pass true on the user's own profile */
  showInsights?: boolean;
  isOwnProfile?: boolean;
  role?: string;
}) {
  const achievements = [
    { label: "Projects Completed", value: stats.projectsCompleted ?? 0, icon: FiBriefcase },
    { label: "Connections", value: stats.collaborators ?? 0, icon: FiUsers },
    { label: "Endorsements", value: stats.endorsements ?? 0, icon: FiAward },
    { label: "Skills", value: stats.skills ?? 0, icon: FiStar },
  ];

  return (
    <div className="flex flex-col gap-6 w-full h-full">
      {/* Activity & Achievements */}
      <div className="w-full bg-white/5 border border-white/10 rounded-[35px] p-6 flex flex-col backdrop-blur-md">
        <h2 className="font-raleway font-bold text-[18px] text-white mb-4">Activity &amp; Achievements</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
          {achievements.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="min-h-28 bg-white/5 border border-white/20 rounded-[30px] flex flex-col items-center justify-center gap-1.5 hover:bg-white/10 transition-colors p-3"
              >
                <Icon className="text-white/40" size={18} />
                <span className="font-raleway font-bold text-[22px] text-white leading-none">{item.value}</span>
                <span className="font-raleway font-normal text-[11px] text-white/45 text-center leading-4">{item.label}</span>
              </div>
            );
          })}
        </div>
        {role && (
          <p className="mt-4 font-raleway text-[12px] text-white/45">
            Primary role: <span className="text-white/70">{role}</span>
          </p>
        )}
      </div>

      {/* Profile Insights (own profile only, and only when the API provides numbers) */}
      {showInsights && (
        <div className="w-full bg-white/5 border border-white/10 rounded-[35px] p-6 flex flex-col backdrop-blur-md">
          <h2 className="font-raleway font-bold text-[18px] text-white mb-4">Profile Insights</h2>
          {insights.length === 0 ? (
            <p className="font-raleway text-sm text-white/45 leading-5">
              Profile views and engagement analytics will appear here when they are available.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {insights.map((item) => {
                const Icon = INSIGHT_ICONS[item.key] ?? FiTrendingUp;
                return (
                  <div key={item.key} className="bg-white/5 border border-white/10 rounded-[14px] p-4 flex flex-col gap-3 min-h-28">
                    <div className="flex items-center justify-between">
                      <Icon className="text-white/40" size={16} />
                      {typeof item.change === "number" && item.change !== 0 && (
                        <span className={`font-raleway font-semibold text-[10px] ${item.change > 0 ? "text-primary-green" : "text-red-400"}`}>
                          {`${item.change > 0 ? "+" : ""}${item.change}%`}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-raleway font-bold text-[22px] text-white leading-none">{fmt(item.value, item.format)}</span>
                      <span className="font-raleway font-normal text-[11px] text-white/45 leading-4">{item.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <SocialLinksSection links={socialLinks} isOwnProfile={isOwnProfile} />
    </div>
  );
}

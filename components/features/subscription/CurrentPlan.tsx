"use client";

import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { LuCrown } from "react-icons/lu";
import { useSubscription } from "@/hooks/subscription/useSubscription";
import Skeleton from "@/components/ui/Skeleton";
import type { UserSubscription } from "@/types/subscription.types";

export const SUBSCRIPTION_HREF = "/profile-settings?tab=subscriptions&view=plans";

type Tier = UserSubscription["tier"];

const TIER_META: Record<
  Tier,
  { label: string; pill: string; accent: string; orb: string; blurb: string }
> = {
  BASIC: {
    label: "Basic",
    pill: "bg-white/10 text-foreground border-white/15 hover:bg-white/15",
    accent: "text-foreground",
    orb: "bg-white/20",
    blurb: "Unlock more job briefs, storage and lower fees.",
  },
  ADVANCE: {
    label: "Advance",
    pill: "bg-sky-400/15 text-sky-300 border-sky-400/40 hover:bg-sky-400/25",
    accent: "text-sky-300",
    orb: "bg-sky-400/40",
    blurb: "Boosted search listing and 7% platform fee.",
  },
  PRO: {
    label: "Pro",
    pill: "bg-primary-green/15 text-primary-green border-primary-green/40 hover:bg-primary-green/25",
    accent: "text-primary-green",
    orb: "bg-primary-green/40",
    blurb: "Unlimited job briefs and 5% platform fee.",
  },
  ELITE: {
    label: "Elite",
    pill: "bg-linear-to-r from-amber-200 to-amber-400 text-black border-amber-300/60 hover:brightness-105",
    accent: "text-amber-300",
    orb: "bg-amber-400/40",
    blurb: "Top placement with the lowest 3% platform fee.",
  },
};

function useCurrentTier() {
  const { useMySubscription } = useSubscription();
  const { data, isLoading } = useMySubscription();
  const tier: Tier = data?.tier ?? "BASIC";
  const needsAttention = data?.status === "PAST_DUE" || data?.status === "UNPAID";
  return { sub: data, tier, isLoading, needsAttention, meta: TIER_META[tier] };
}

/** Compact pill for the dashboard header. Links to the subscription page. */
export function CurrentPlanPill() {
  const { tier, isLoading, needsAttention, meta } = useCurrentTier();

  if (isLoading) return <Skeleton className="h-9 w-28 rounded-full" />;

  return (
    <Link
      href={SUBSCRIPTION_HREF}
      aria-label={`Current plan: ${meta.label}. Manage subscription`}
      className={`relative flex items-center gap-2 h-9 px-3.5 rounded-full border text-[13px] font-semibold font-sans whitespace-nowrap transition-all active:scale-95 ${meta.pill}`}
    >
      <LuCrown size={15} />
      <span>{meta.label}</span>
      {needsAttention && (
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent-red ring-2 ring-background" />
      )}
    </Link>
  );
}

/** Small plan chip for the profile overview. Links to the subscription page. */
export function CurrentPlanBadge() {
  const { tier, isLoading, needsAttention, meta } = useCurrentTier();

  if (isLoading) return <Skeleton className="h-7 w-24 rounded-full" />;

  return (
    <Link
      href={SUBSCRIPTION_HREF}
      className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full border text-[12px] font-semibold whitespace-nowrap transition-all active:scale-95 ${meta.pill}`}
    >
      <LuCrown size={13} />
      <span>{meta.label} plan</span>
      {tier === "BASIC" && <FiArrowRight size={12} />}
      {needsAttention && <span className="w-2 h-2 rounded-full bg-accent-red" />}
    </Link>
  );
}

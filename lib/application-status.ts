import { HiCheckCircle, HiClock, HiXCircle, HiBan, HiPaperAirplane } from "react-icons/hi";
import type { IconType } from "react-icons";

export type ApplicationStage = "submitted" | "review" | "accepted" | "declined" | "cancelled";

export interface StatusStyle {
  stage: ApplicationStage;
  label: string;
  icon: IconType;
  /** pill classes: readable in Default, Dark and Light */
  pill: string;
  text: string;
}

const STYLES: Record<ApplicationStage, StatusStyle> = {
  submitted: { stage: "submitted", label: "Submitted", icon: HiPaperAirplane, pill: "bg-accent-blue/15 border-accent-blue/30", text: "text-accent-blue theme-light:text-[#1D4ED8]!" },
  review: { stage: "review", label: "Under review", icon: HiClock, pill: "bg-accent-yellow/15 border-accent-yellow/30", text: "text-accent-yellow theme-light:text-[#7A4F00]!" },
  accepted: { stage: "accepted", label: "Accepted", icon: HiCheckCircle, pill: "bg-primary-green/15 border-primary-green/30", text: "text-primary-green theme-light:text-[#2A6014]!" },
  declined: { stage: "declined", label: "Declined", icon: HiXCircle, pill: "bg-accent-red/15 border-accent-red/30", text: "text-red-400 theme-light:text-[#A31616]!" },
  cancelled: { stage: "cancelled", label: "Cancelled", icon: HiBan, pill: "bg-white/10 border-white/15", text: "text-text-muted-theme" },
};

/** Accepts backend values (APPLIED, ACCEPTED, REJECTED, CANCELLED) and the friendly labels already used in the UI */
export const applicationStage = (raw?: string | null): ApplicationStage => {
  switch (String(raw ?? "").trim().toLowerCase()) {
    case "applied":
    case "under review":
    case "pending":
      return "review";
    case "accepted":
      return "accepted";
    case "rejected":
    case "declined":
      return "declined";
    case "cancelled":
    case "canceled":
      return "cancelled";
    default:
      return "submitted";
  }
};

export const applicationStatusStyle = (raw?: string | null): StatusStyle => STYLES[applicationStage(raw)];

/** Only http(s) links may be opened from an application (the pitch/portfolio is user supplied) */
export const safeExternalUrl = (value?: string | null): string | null => {
  if (!value) return null;
  const v = value.trim();
  const withScheme = /^https?:\/\//i.test(v) ? v : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v) ? `https://${v}` : "";
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
};

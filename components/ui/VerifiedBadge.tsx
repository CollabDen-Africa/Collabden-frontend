import React from "react";
import { HiBadgeCheck } from "react-icons/hi";

/**
 * The one verified badge used everywhere (featured, grid and list project cards, collaborator cards, profiles).
 * "Verified" always means the same thing: the person has completed identity verification.
 */
export default function VerifiedBadge({
  size = 16,
  className = "",
  label = "Identity verified",
}: {
  size?: number;
  className?: string;
  label?: string;
}) {
  return (
    <span title={label} aria-label={label} role="img" className={`inline-flex shrink-0 ${className}`}>
      <HiBadgeCheck size={size} className="text-primary-green" />
    </span>
  );
}

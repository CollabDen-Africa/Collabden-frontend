"use client";

import React, { useState } from "react";
import { FiShield, FiLock, FiInfo } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import VerificationModal from "@/components/features/profile/VerificationModal";

interface VerificationPanelProps {
  isVerified: boolean;
  isPending?: boolean;
  profile?: any;
}

export default function VerificationPanel({
  isVerified,
  isPending = false,
  profile,
}: VerificationPanelProps) {
  const { user, refreshUser } = useAuth();
  const [localPending, setLocalPending] = useState(isPending);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const defaultFirstName = profile?.firstName || (user as any)?.firstName || "";
  const defaultLastName = profile?.lastName || (user as any)?.lastName || "";

  const userCreated = profile?.createdAt || (user as any)?.createdAt;
  const memberSince =
    userCreated && !isNaN(new Date(userCreated).getTime())
      ? new Date(userCreated).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "Recently";

  const statusLabel = isVerified ? "Verified" : localPending ? "Under Review" : "Unverified";
  const statusColor = isVerified ? "text-primary-green" : localPending ? "text-accent-yellow" : "text-[#FC6B6B]";

  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    profile?.legalName ||
    profile?.displayName ||
    [(user as any)?.firstName, (user as any)?.lastName].filter(Boolean).join(" ") ||
    "Not Set";

  const userIdDisplay = profile?.id
    ? `USR-${profile.id.substring(0, 6)}`
    : (user as any)?.id
      ? `USR-${(user as any).id.substring(0, 6)}`
      : "USR-----";

  const userEmail = profile?.email || (user as any)?.email || "Not Set";
  const accountType = profile?.role || (user as any)?.role || "Collaborator";

  // --- STATE 1: UNVERIFIED ---
  if (!isVerified && !localPending) {
    return (
      <>
        <div className="w-full bg-white/5 border-[0.8px] border-white/10 rounded-[18px] p-6 lg:p-8 flex flex-col gap-6 backdrop-blur-md">
          <div className="flex items-center gap-3 border-b border-white/10 pb-6">
            <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-white shrink-0">
              <FiShield size={24} />
            </div>
            <div className="flex flex-col">
              <h3 className="font-raleway font-bold text-[20px] text-white">Identity Verification</h3>
              <p className="font-inter text-[14px] text-white/50">
                Verify your identity to unlock secure payments, legal agreements, and other protected features.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2 text-white/40">
              <FiLock size={12} className="text-primary-green shrink-0" />
              <span className="font-inter text-[12px]">Your data is encrypted and never shared.</span>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto bg-primary-green hover:bg-primary-green/90 text-white font-raleway font-semibold text-[14px] px-8 py-3 rounded-full transition-colors shadow-[0_4px_14px_rgba(115,191,68,0.25)]"
            >
              Verify My Identity
            </button>
          </div>
        </div>

        <VerificationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            setLocalPending(true);
            refreshUser();
          }}
          defaultFirstName={defaultFirstName}
          defaultLastName={defaultLastName}
        />
      </>
    );
  }

  // --- STATE 2 & 3: SUMMARY VIEW (Pending or Verified) ---
  return (
    <div className="w-full flex flex-col xl:flex-row gap-5 xl:gap-6">
      {/* LEFT COLUMN: User Information */}
      <div className="flex-1 bg-white/5 border-[0.8px] border-white/10 rounded-[18px] p-[20px] flex flex-col backdrop-blur-md">
        <h3 className="font-raleway font-bold text-[12px] uppercase tracking-[0.84px] text-white/45 mb-3">
          User Information
        </h3>

        <div className="flex flex-col w-full">
          <div className="flex justify-between items-center py-[9px] border-b border-white/10">
            <span className="font-inter text-[12px] text-white/45">Full Name</span>
            <span className="font-raleway font-semibold text-[12px] text-white">{fullName}</span>
          </div>
          <div className="flex justify-between items-center py-[9px] border-b border-white/10">
            <span className="font-inter text-[12px] text-white/45">User ID</span>
            <span className="font-raleway font-semibold text-[12px] text-accent-soft-blue">{userIdDisplay}</span>
          </div>
          <div className="flex justify-between items-center py-[9px] border-b border-white/10">
            <span className="font-inter text-[12px] text-white/45">Email</span>
            <span className="font-raleway font-semibold text-[12px] text-white">{userEmail}</span>
          </div>
          <div className="flex justify-between items-center py-[9px] border-b border-white/10">
            <span className="font-inter text-[12px] text-white/45">Account Type</span>
            <span className="font-raleway font-semibold text-[12px] text-white">{accountType}</span>
          </div>
          <div className="flex justify-between items-center py-[9px] border-b border-white/10">
            <span className="font-inter text-[12px] text-white/45">Member Since</span>
            <span className="font-raleway font-semibold text-[12px] text-white">{memberSince}</span>
          </div>
          <div className="flex justify-between items-center py-[9px]">
            <span className="font-inter text-[12px] text-white/45">Current Status</span>
            <span className={`font-raleway font-semibold text-[12px] ${statusColor}`}>{statusLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

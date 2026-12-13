"use client";

import React, { useState } from "react";
import Button from "@/components/ui/Button";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { FiGlobe } from "react-icons/fi";
import {
  FaLinkedinIn,
  FaInstagram,
  FaBehance,
  FaDribbble,
  FaSpotify,
  FaYoutube,
  FaXTwitter,
} from "react-icons/fa6";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/hooks/profile/useProfile";
import { getFriendlyError } from "@/lib/error-messages";
import {
  normalizeSocialLink,
  platformOf,
  PLATFORM_EXAMPLES,
  type SocialPlatformId,
} from "@/lib/social-links";

const BASE_ACCOUNTS: { id: SocialPlatformId; platform: string; bg: string; icon: React.ElementType }[] = [
  { id: "linkedin", platform: "LinkedIn", bg: "bg-[#0A66C2]", icon: FaLinkedinIn },
  { id: "instagram", platform: "Instagram", bg: "bg-gradient-to-tr from-[#FFDD55] via-[#FF543E] to-[#C837AB]", icon: FaInstagram },
  { id: "behance", platform: "Behance", bg: "bg-[#000000] border border-white/20", icon: FaBehance },
  { id: "dribbble", platform: "Dribbble", bg: "bg-[#EA4C89]", icon: FaDribbble },
  { id: "spotify", platform: "Spotify", bg: "bg-[#1ED760]", icon: FaSpotify },
  { id: "youtube", platform: "YouTube", bg: "bg-[#FF0000]", icon: FaYoutube },
  { id: "twitter", platform: "X (Twitter)", bg: "bg-[#000000] border border-white/20", icon: FaXTwitter },
  { id: "web", platform: "Personal Website", bg: "bg-[#204F99]", icon: FiGlobe },
];

const friendlySaveError = (err: any): string => {
  if (err?.code === "DUPLICATE_LINK") return "That link is already on your profile.";
  if (err?.code === "LINK_LIMIT") return "You can add up to 10 links. Remove one first.";
  return getFriendlyError(err, "profile.update").message;
};

export default function ProfileSettingsLinkedAccounts() {
  const { user } = useAuth();
  const { useUserProfile, useAddSocialLink, useRemoveSocialLink } = useProfile();
  const { data: profile } = useUserProfile(user?.id || "");
  const addLink = useAddSocialLink(user?.id || "");
  const removeLink = useRemoveSocialLink(user?.id || "");

  const [editing, setEditing] = useState<SocialPlatformId | null>(null);
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [disconnecting, setDisconnecting] = useState<{ id: SocialPlatformId; platform: string; url: string } | null>(null);

  // Only socialLinks belong here; portfolioLinks are managed on the portfolio.
  const userLinks: string[] = Array.isArray(profile?.socialLinks) ? profile.socialLinks : [];

  const accounts = BASE_ACCOUNTS.map((account) => {
    const matchedUrl = userLinks.find((url) => typeof url === "string" && platformOf(url) === account.id);
    return {
      ...account,
      url: matchedUrl || "",
      username: matchedUrl ? matchedUrl.replace(/^https?:\/\/(www\.)?/, "") : "",
      connected: Boolean(matchedUrl),
    };
  });

  const startEditing = (id: SocialPlatformId) => {
    setEditing(id);
    setValue("");
    setFieldError(null);
    setStatus(null);
  };

  const cancelEditing = () => {
    setEditing(null);
    setValue("");
    setFieldError(null);
  };

  const handleSave = (account: (typeof accounts)[number]) => {
    const check = normalizeSocialLink(value, account.id);
    if (!check.ok) {
      setFieldError(check.error);
      return;
    }
    setFieldError(null);
    addLink.mutate(check.url, {
      onSuccess: () => {
        setStatus({ tone: "success", message: `${account.platform} connected.` });
        cancelEditing();
      },
      onError: (err) => setFieldError(friendlySaveError(err)),
    });
  };

  const handleDisconnect = () => {
    if (!disconnecting) return;
    const target = disconnecting;
    removeLink.mutate(target.url, {
      onSuccess: () => {
        setStatus({ tone: "success", message: `${target.platform} disconnected.` });
        setDisconnecting(null);
      },
      onError: (err) => {
        setStatus({ tone: "error", message: friendlySaveError(err) });
        setDisconnecting(null);
      },
    });
  };

  return (
    <div className="flex flex-col w-full flex-1 gap-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col gap-1.5">
        <h1 className="font-raleway font-semibold text-2xl sm:text-[26.4px] leading-8.5 text-white">
          Linked Accounts
        </h1>
        <p className="font-raleway font-normal text-base sm:text-[20.5px] leading-6 sm:leading-7.25 text-white/50">
          Add links to your professional profiles to enrich your profile
        </p>
      </div>

      {status && (
        <div
          role={status.tone === "error" ? "alert" : "status"}
          className={`rounded-2xl border px-4 py-3 text-sm ${
            status.tone === "success"
              ? "border-primary-green/40 bg-primary-green/10 text-primary-green"
              : "border-accent-red-alt/40 bg-accent-red-alt/10 text-accent-red-alt"
          }`}
        >
          {status.message}
        </div>
      )}

      {/* Grid Container */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 w-full">
        {accounts.map((account) => {
          const Icon = account.icon;
          const isEditing = editing === account.id;

          return (
            <div
              key={account.id}
              className="bg-card-glass-bg border border-border-muted/30 rounded-[28px] sm:rounded-[35px] p-4 sm:p-6 flex flex-col gap-4 backdrop-blur-md transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
                  {/* Brand Icon Badge */}
                  <div className={`w-12 h-12 sm:w-[58.6px] sm:h-[58.6px] rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${account.bg}`}>
                    <Icon className="!text-white text-[22px] sm:text-[24px]" />
                  </div>

                  {/* Text Data */}
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="font-raleway font-medium text-lg sm:text-[20.5px] text-white truncate">
                      {account.platform}
                    </span>
                    {account.connected && (
                      <a
                        href={account.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-sans text-sm sm:text-[17.6px] text-white/60 truncate hover:text-white hover:underline"
                      >
                        {account.username}
                      </a>
                    )}
                    <span className={`font-sans text-[13px] sm:text-[14.6px] truncate ${account.connected ? "text-primary-green" : "text-white/40"}`}>
                      {account.connected ? "Connected" : "Not connected"}
                    </span>
                  </div>
                </div>

                {/* Action Button */}
                {account.connected ? (
                  <Button
                    variant="outline"
                    onClick={() => setDisconnecting({ id: account.id, platform: account.platform, url: account.url })}
                    className="text-base sm:text-[17.6px] border-white/20 text-white/75! shrink-0 w-full sm:w-auto hover:bg-accent-red-alt/40! hover:text-white! hover:border-border-muted/10"
                  >
                    Disconnect
                  </Button>
                ) : !isEditing ? (
                  <Button
                    variant="primary"
                    onClick={() => startEditing(account.id)}
                    className="text-base sm:text-[17.6px] shrink-0 w-full sm:w-auto"
                  >
                    Connect
                  </Button>
                ) : null}
              </div>

              {/* Inline connect form */}
              {isEditing && (
                <form
                  className="flex flex-col gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSave(account);
                  }}
                >
                  <label htmlFor={`link-${account.id}`} className="text-xs font-semibold uppercase tracking-wider text-white/50">
                    Link to your {account.platform} {account.id === "web" ? "" : "profile"}
                  </label>
                  <input
                    id={`link-${account.id}`}
                    autoFocus
                    type="url"
                    inputMode="url"
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      if (fieldError) setFieldError(null);
                    }}
                    placeholder={PLATFORM_EXAMPLES[account.id]}
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? `link-${account.id}-error` : undefined}
                    className="w-full rounded-xl bg-card-glass-dark border border-border-muted/40 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-primary-green/60"
                  />
                  {fieldError && (
                    <p id={`link-${account.id}-error`} role="alert" className="text-sm text-accent-red-alt">
                      {fieldError}
                    </p>
                  )}
                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={cancelEditing} disabled={addLink.isPending} className="w-full sm:w-auto">
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" disabled={addLink.isPending || !value.trim()} className="w-full sm:w-auto">
                      {addLink.isPending ? "Saving…" : "Save link"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmationModal
        isOpen={!!disconnecting}
        onClose={() => setDisconnecting(null)}
        onConfirm={handleDisconnect}
        title={`Disconnect ${disconnecting?.platform ?? "account"}?`}
        description="This removes the link from your profile. You can add it again any time."
        confirmText="Disconnect"
        cancelText="Keep it"
        variant="danger"
        isLoading={removeLink.isPending}
      />
    </div>
  );
}

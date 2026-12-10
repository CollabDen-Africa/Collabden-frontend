"use client";
import { useEffect, useRef, useState } from "react";
import { FiX, FiLink, FiExternalLink } from "react-icons/fi";
import profileService, { type LinkPreview } from "@/services/profile.service";
import { getFriendlyMessage } from "@/lib/error-messages";

/** Links are stored as plain URLs on the profile; the preview is only for the user to check what they're adding. */
export interface PortfolioLinkInput {
  url: string;
}

const PREVIEW_MESSAGES: Record<string, string> = {
  invalid_url: "That doesn't look like a valid web address. Please check it and try again.",
  blocked: "We can't preview that address. Please use a public link to your work.",
  rate_limited: "You're adding links too quickly. Please wait a moment and try again.",
  unreachable: "We couldn't reach that link. Please check it and try again.",
  forbidden: "We couldn't preview that link. Please try again.",
};

const normalise = (raw: string) => {
  const value = raw.trim();
  if (!value) return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const u = new URL(withScheme);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
};

export default function AddPortfolioLinkModal({
  isOpen,
  onClose,
  onSave,
  existingUrls = [],
  maxLinks = 10,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: PortfolioLinkInput) => Promise<unknown>;
  existingUrls?: string[];
  /** The backend allows at most this many portfolio links */
  maxLinks?: number;
}) {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0); // ignore a preview that finishes after the user changed the URL

  useEffect(() => {
    if (!isOpen) return;
    setUrl(""); setPreview(null); setError(null); setLoading(false); setSaving(false);
    requestId.current++;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const loadPreview = async () => {
    const normalised = normalise(url);
    if (existingUrls.length >= maxLinks) { setError(`You can add up to ${maxLinks} portfolio links. Remove one to add another.`); setPreview(null); return; }
    if (!normalised) { setError(PREVIEW_MESSAGES.invalid_url); setPreview(null); return; }
    if (existingUrls.some((u) => u.replace(/\/$/, "") === normalised.replace(/\/$/, ""))) {
      setError("That link is already in your portfolio."); setPreview(null); return;
    }
    const id = ++requestId.current;
    setLoading(true); setError(null); setPreview(null);
    try {
      const result = await profileService.fetchLinkPreview(normalised);
      if (id !== requestId.current) return;
      setPreview(result);
    } catch (e: any) {
      if (id !== requestId.current) return;
      setError(PREVIEW_MESSAGES[e?.code] || PREVIEW_MESSAGES.unreachable);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  const save = async () => {
    if (!preview || saving) return;
    setSaving(true); setError(null);
    try {
      await onSave({ url: preview.url });
      onClose();
    } catch (e) {
      setError(getFriendlyMessage(e, "profile.portfolioLink"));
      setSaving(false);
    }
  };

  const host = preview ? new URL(preview.url).hostname.replace(/^www\./, "") : "";

  return (
    <div className="fixed inset-0 z-90 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="add-link-title">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10 bg-popover p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="add-link-title" className="font-raleway font-bold text-[18px] text-white">Add a portfolio link</h2>
            <p className="font-raleway text-[13px] text-white/50 mt-1">Paste a link to your work. We&apos;ll show it as a preview card.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white">
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); loadPreview(); }} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <FiLink className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
            <input
              ref={inputRef}
              type="text"
              inputMode="url"
              value={url}
              onChange={(e) => { setUrl(e.target.value); if (error) setError(null); }}
              placeholder="https://yourwork.com/project"
              aria-label="Link address"
              className="w-full h-11 rounded-full bg-white/5 border border-white/10 pl-10 pr-4 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-primary-green"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="h-11 px-6 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-[13px] font-bold text-white disabled:opacity-50"
          >
            {loading ? "Loading…" : "Preview"}
          </button>
        </form>

        {error && (
          <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">{error}</p>
        )}

        {preview && (
          <div className="flex flex-col gap-4">
            <div className="h-45 border border-white/10 rounded-[14px] relative overflow-hidden bg-zinc-800">
              {preview.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.image} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
              <FiExternalLink className="absolute top-3 right-3 text-white/70" size={14} />
              <div className="absolute bottom-4 left-4 right-4 flex flex-col">
                <span className="font-raleway font-bold text-[14px] text-white leading-5 line-clamp-2">{preview.title}</span>
                <span className="font-raleway text-[12px] text-white/60 mt-1 truncate">{preview.siteName || host}</span>
              </div>
            </div>
            {preview.fallback && (
              <p className="text-[12px] text-white/50">We couldn&apos;t read details from this page, so only the address will be shown. You can still add it.</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-11 px-6 rounded-full border border-white/10 text-[13px] font-bold text-white/70 hover:bg-white/5">Cancel</button>
          <button
            type="button"
            onClick={save}
            disabled={!preview || saving}
            className="h-11 px-6 rounded-full bg-primary-green text-[13px] font-bold text-white hover:brightness-110 disabled:opacity-50"
          >
            {saving ? "Adding…" : "Add to portfolio"}
          </button>
        </div>
      </div>
    </div>
  );
}

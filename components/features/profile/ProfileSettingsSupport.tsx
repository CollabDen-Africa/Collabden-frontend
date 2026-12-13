"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  FiMessageCircle,
  FiAlertOctagon,
  FiBookOpen,
  FiArrowRight,
  FiStar,
  FiLoader,
  FiExternalLink,
} from "react-icons/fi";
import { LuLightbulb } from "react-icons/lu";
import Button from "@/components/ui/Button";
import { useSecurity } from "@/hooks/security/useSecurity";
import { getFriendlyMessage } from "@/lib/error-messages";
import FeedbackPanel from "./support/FeedbackPanel";
import FeatureRequestsPanel from "./support/FeatureRequestsPanel";

/**
 * Where the Knowledge Base and the status page live. Set these in .env:
 *   NEXT_PUBLIC_HELP_URL=https://help.yourdomain.com
 *   NEXT_PUBLIC_STATUS_URL=https://status.yourdomain.com
 * Until they are set the Knowledge Base card says "Coming soon" and the status bar is hidden.
 */
const HELP_URL = process.env.NEXT_PUBLIC_HELP_URL || "";
const STATUS_URL = process.env.NEXT_PUBLIC_STATUS_URL || "";

type TicketKind = "contact" | "report";
/** Feedback and feature requests have their own endpoints and panels. */
type PanelKind = TicketKind | "feedback" | "features";

/** Contact and bug reports are filed as support tickets with a tag in the subject. */
const KINDS: Record<TicketKind, { tag: string; heading: string; subjectLabel: string; subjectPlaceholder: string; messagePlaceholder: string; submit: string; success: string }> = {
  contact: {
    tag: "Support",
    heading: "Contact Support",
    subjectLabel: "Subject",
    subjectPlaceholder: "How can we help?",
    messagePlaceholder: "Tell us what you need help with...",
    submit: "Send message",
    success: "Message sent. Our support team will get back to you shortly.",
  },
  report: {
    tag: "Bug report",
    heading: "Report a Problem",
    subjectLabel: "What went wrong?",
    subjectPlaceholder: "e.g. Voice notes won't play",
    messagePlaceholder: "What did you do, what did you expect, and what happened instead? Include the page you were on.",
    submit: "Send report",
    success: "Report sent. Thanks for helping us fix it.",
  },
};

const SUBJECT_MAX = 100;
const MESSAGE_MAX = 2000;

const SUPPORT_CARDS: { id: string; kind?: PanelKind; title: string; desc: string; link: string; color: string; icon: React.ElementType }[] = [
  { id: "contact", kind: "contact", title: "Contact Support", desc: "Send a message to our support team", link: "Message Us", color: "#6495ED", icon: FiMessageCircle },
  { id: "report", kind: "report", title: "Report a Problem", desc: "Let us know about bugs or unexpected behavior", link: "Report", color: "#FF0000", icon: FiAlertOctagon },
  { id: "knowledge", title: "Knowledge Base", desc: "Browse guides, tutorials, and documentation", link: "Browse", color: "#73BF44", icon: FiBookOpen },
  { id: "feedback", kind: "feedback", title: "Submit Feedback", desc: "Share your experience with the CollabDen team", link: "Send Feedback", color: "#FBBC04", icon: FiStar },
  { id: "features", kind: "features", title: "Feature Requests", desc: "Suggest a feature you'd like to see", link: "Request Feature", color: "#9B59B6", icon: LuLightbulb },
];

export default function ProfileSettingsSupport() {
  const { useCreateSupportTicket } = useSecurity();
  const createTicketMutation = useCreateSupportTicket();

  const [kind, setKind] = useState<PanelKind | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  // When a card opens the form, bring it into view and focus the first field so it's obvious something happened.
  useEffect(() => {
    if (!kind) return;
    const id = window.requestAnimationFrame(() => {
      (formRef.current || panelRef.current)?.scrollIntoView({ behavior: "smooth", block: "start" });
      subjectRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [kind]);

  const openForm = (next: PanelKind) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (next !== kind) {
      setSubject("");
      setMessage("");
    }
    setStatus(null);
    setKind(next);
    // Already open (same card clicked again): the effect above won't re-run, so scroll here too.
    if (next === kind) {
      (formRef.current || panelRef.current)?.scrollIntoView({ behavior: "smooth", block: "start" });
      subjectRef.current?.focus({ preventScroll: true });
    }
  };

  const closeForm = () => {
    setKind(null);
    setStatus(null);
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kind || kind === "feedback" || kind === "features" || !subject.trim() || !message.trim()) return;
    const config = KINDS[kind];

    try {
      await createTicketMutation.mutateAsync({
        subject: `[${config.tag}] ${subject.trim()}`,
        message: message.trim(),
      });
      setStatus({ tone: "success", text: config.success });
      setSubject("");
      setMessage("");
      closeTimer.current = setTimeout(closeForm, 4000);
    } catch (err) {
      setStatus({ tone: "error", text: getFriendlyMessage(err, "support.ticket") });
    }
  };

  const config = kind && kind !== "feedback" && kind !== "features" ? KINDS[kind] : null;
  const inputClass =
    "w-full rounded-xl bg-card-glass-dark border border-border-muted/40 px-4 text-white outline-none focus:border-primary-green placeholder:text-white/30";

  return (
    <div className="flex flex-col w-full flex-1 gap-8 animate-in fade-in duration-300 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-1.5 mb-3">
        <h1 className="font-inter font-semibold text-2xl sm:text-[26.4px] leading-8.5 text-white">Support & Help</h1>
        <p className="font-inter font-normal text-base sm:text-[20.5px] leading-6 sm:leading-7.25 text-text-muted">
          We&apos;re here whenever you need us
        </p>
      </div>

      {/* Support Cards Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 w-full">
        {SUPPORT_CARDS.map((card) => {
          const Icon = card.icon;
          const isKnowledge = card.id === "knowledge";
          const active = card.kind && card.kind === kind;
          const comingSoon = isKnowledge && !HELP_URL;

          const inner = (
            <>
              <span className="font-inter font-semibold text-base sm:text-[17.6px]">
                {comingSoon ? "Coming soon" : card.link}
              </span>
              {isKnowledge && !comingSoon ? <FiExternalLink size={18} /> : !comingSoon ? <FiArrowRight size={18} /> : null}
            </>
          );

          return (
            <div
              key={card.id}
              className={`bg-card-glass-bg border rounded-[28px] sm:rounded-[35px] p-5 sm:p-7.25 flex flex-col justify-between h-full backdrop-blur-md sm:min-h-58.75 group transition-all ${
                active ? "border-primary-green/60" : "border-border-muted/30 hover:border-border-muted/60"
              }`}
            >
              <div className="flex flex-col gap-4">
                <div
                  className="w-12 h-12 sm:w-[58.6px] sm:h-[58.6px] rounded-[20px] sm:rounded-[23.5px] flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${card.color}18` }}
                >
                  <Icon size={26} color={card.color} />
                </div>
                <div className="flex flex-col gap-0.75">
                  <span className="font-inter font-medium text-lg sm:text-[20.5px] text-white">{card.title}</span>
                  <span className="font-inter font-medium text-sm sm:text-[17.6px] text-white/50 leading-5.75">{card.desc}</span>
                </div>
              </div>

              {isKnowledge ? (
                comingSoon ? (
                  <span className="flex items-center gap-1.5 mt-4 w-fit opacity-50" style={{ color: card.color }} aria-disabled="true">
                    {inner}
                  </span>
                ) : (
                  <a
                    href={HELP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 mt-4 w-fit group-hover:opacity-80 transition-opacity"
                    style={{ color: card.color }}
                  >
                    {inner}
                  </a>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => card.kind && openForm(card.kind)}
                  aria-expanded={Boolean(active)}
                  className="flex items-center gap-1.5 mt-4 w-fit group-hover:opacity-80 transition-opacity"
                  style={{ color: card.color }}
                >
                  {inner}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Feedback and feature requests */}
      {kind === "feedback" && (
        <div ref={panelRef} className="scroll-mt-24">
          <FeedbackPanel onClose={closeForm} />
        </div>
      )}
      {kind === "features" && (
        <div ref={panelRef} className="scroll-mt-24">
          <FeatureRequestsPanel onClose={closeForm} />
        </div>
      )}

      {/* Ticket form (contact / report a problem) */}
      {config && (
        <form
          ref={formRef}
          onSubmit={handleSubmitTicket}
          className="w-full scroll-mt-24 bg-card-glass-bg border border-border-muted/30 rounded-[28px] sm:rounded-[35px] p-5 sm:p-8 flex flex-col gap-4 animate-in slide-in-from-bottom-6 duration-300"
        >
          <h2 className="font-raleway font-semibold text-xl sm:text-[22px] text-white">{config.heading}</h2>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="support-subject" className="text-[14px] text-white/70">{config.subjectLabel}</label>
            <input
              id="support-subject"
              ref={subjectRef}
              type="text"
              required
              maxLength={SUBJECT_MAX}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={config.subjectPlaceholder}
              className={`${inputClass} h-11.25`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="support-message" className="text-[14px] text-white/70">Message</label>
            <textarea
              id="support-message"
              required
              rows={5}
              maxLength={MESSAGE_MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={config.messagePlaceholder}
              className={`${inputClass} p-4 resize-none`}
            />
            <span className="text-xs text-white/40 self-end">{message.length}/{MESSAGE_MAX}</span>
          </div>

          {status && (
            <p
              role={status.tone === "error" ? "alert" : "status"}
              className={`text-[14px] ${status.tone === "success" ? "text-primary-green" : "text-red-400"}`}
            >
              {status.text}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 mt-2">
            <Button type="button" variant="outline" onClick={closeForm} className="text-white border-white/10 w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createTicketMutation.isPending || !subject.trim() || !message.trim()}
              className="bg-primary-green text-white px-6 w-full sm:w-auto"
            >
              {createTicketMutation.isPending ? <FiLoader className="animate-spin m-auto" /> : config.submit}
            </Button>
          </div>
        </form>
      )}

      {/* System status: only shown when a real status page is configured */}
      {STATUS_URL && (
        <div className="w-full bg-primary-green/5 border-[1.6px] border-primary-green/15 rounded-[28px] sm:rounded-[35px] px-5 sm:px-7.25 py-5 flex flex-row items-center justify-between gap-4 backdrop-blur-md mt-2.5">
          <div className="flex items-center gap-4">
            <div className="w-[11.7px] h-[11.7px] bg-primary-green rounded-full shadow-[0_0_8px_rgba(115,191,68,0.8)] animate-pulse shrink-0" />
            <span className="font-inter font-normal text-base sm:text-[20.5px] text-white">Service status</span>
          </div>
          <a
            href={STATUS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-primary-green hover:brightness-125 transition-all shrink-0"
          >
            <span className="font-inter font-medium text-base sm:text-[17.6px]">Status Page</span>
            <FiExternalLink size={18} />
          </a>
        </div>
      )}
    </div>
  );
}

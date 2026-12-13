"use client";

import React, { useState } from "react";
import { FiStar, FiLoader } from "react-icons/fi";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { useFeedback } from "@/hooks/feedback/useFeedback";
import { getFriendlyMessage } from "@/lib/error-messages";
import type { FeedbackCategory, FeedbackStatus } from "@/services/feedback.service";

const CATEGORY_LABELS: Record<string, FeedbackCategory> = {
  General: "GENERAL",
  "Bug or error": "BUG",
  "Ease of use": "USABILITY",
  Payments: "PAYMENTS",
  Other: "OTHER",
};

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  NEW: "Received",
  REVIEWED: "Reviewed",
  CLOSED: "Closed",
};

const SUBJECT_MIN = 3;
const SUBJECT_MAX = 150;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 5000;

const inputClass =
  "w-full rounded-xl bg-card-glass-dark border border-border-muted/40 px-4 text-white outline-none focus:border-primary-green placeholder:text-white/30";

export default function FeedbackPanel({ onClose }: { onClose: () => void }) {
  const { useSubmitFeedback, useMyFeedback } = useFeedback();
  const submitMutation = useSubmitFeedback();
  const { data: mine } = useMyFeedback(1);

  const [category, setCategory] = useState("General");
  const [rating, setRating] = useState(0);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const valid = subject.trim().length >= SUBJECT_MIN && message.trim().length >= MESSAGE_MIN;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setStatus(null);
    try {
      await submitMutation.mutateAsync({
        subject: subject.trim(),
        message: message.trim(),
        category: CATEGORY_LABELS[category],
        ...(rating ? { rating } : {}),
      });
      setStatus({ tone: "success", text: "Thanks! Your feedback has been sent to the CollabDen team." });
      setSubject("");
      setMessage("");
      setRating(0);
    } catch (err) {
      setStatus({ tone: "error", text: getFriendlyMessage(err, "feedback.submit") });
    }
  };

  const history = mine?.feedback ?? [];

  return (
    <div className="w-full scroll-mt-24 bg-card-glass-bg border border-border-muted/30 rounded-[28px] sm:rounded-[35px] p-5 sm:p-8 flex flex-col gap-6 animate-in slide-in-from-bottom-6 duration-300">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <h2 className="font-raleway font-semibold text-xl sm:text-[22px] text-white">Share Your Feedback</h2>
        <p className="text-[14px] text-white/50">
          This goes privately to the CollabDen team. You can follow its status below.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] text-white/70">Category</span>
            <Select
              value={category}
              onChange={setCategory}
              options={Object.keys(CATEGORY_LABELS)}
              variant="glass"
              placeholder="General"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] text-white/70">How would you rate CollabDen? (optional)</span>
            <div className="flex items-center gap-1 h-11.25" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onClick={() => setRating(rating === n ? 0 : n)}
                  className="p-1"
                >
                  <FiStar
                    size={24}
                    className={n <= rating ? "text-[#FBBC04]" : "text-white/30"}
                    fill={n <= rating ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="fb-subject" className="text-[14px] text-white/70">Topic</label>
          <input
            id="fb-subject"
            type="text"
            required
            minLength={SUBJECT_MIN}
            maxLength={SUBJECT_MAX}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. The marketplace"
            className={`${inputClass} h-11.25`}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="fb-message" className="text-[14px] text-white/70">Message</label>
          <textarea
            id="fb-message"
            required
            minLength={MESSAGE_MIN}
            maxLength={MESSAGE_MAX}
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What's working well, and what could be better?"
            className={`${inputClass} p-4 resize-none`}
          />
          <div className="flex justify-between text-xs text-white/40">
            <span>{message.trim().length > 0 && message.trim().length < MESSAGE_MIN ? `At least ${MESSAGE_MIN} characters` : ""}</span>
            <span>{message.length}/{MESSAGE_MAX}</span>
          </div>
        </div>

        {status && (
          <p
            role={status.tone === "error" ? "alert" : "status"}
            className={`text-[14px] ${status.tone === "success" ? "text-primary-green" : "text-red-400"}`}
          >
            {status.text}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row gap-3 mt-1">
          <Button type="button" variant="outline" onClick={onClose} className="text-white border-white/10 w-full sm:w-auto">
            Close
          </Button>
          <Button
            type="submit"
            disabled={submitMutation.isPending || !valid}
            className="bg-primary-green text-white px-6 w-full sm:w-auto"
          >
            {submitMutation.isPending ? <FiLoader className="animate-spin m-auto" /> : "Send feedback"}
          </Button>
        </div>
      </form>

      {history.length > 0 && (
        <div className="flex flex-col gap-3 pt-6 border-t border-white/10">
          <h3 className="font-raleway font-semibold text-[18px] text-white">Your previous feedback</h3>
          <ul className="flex flex-col gap-2">
            {history.map((f) => (
              <li
                key={f.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-black/10 border border-white/10 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-white truncate">{f.subject}</p>
                  <p className="text-[13px] text-white/50">
                    {new Date(f.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
                <span className="shrink-0 text-[13px] font-medium px-3 py-1 rounded-full bg-white/10 text-white/80">
                  {STATUS_LABEL[f.status] ?? f.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

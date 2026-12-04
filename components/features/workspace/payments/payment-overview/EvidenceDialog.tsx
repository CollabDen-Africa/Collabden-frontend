"use client";
import { useEffect, useState } from "react";
import { FiCheck, FiFile, FiLink, FiPlus, FiSend, FiX } from "react-icons/fi";
import Button from "@/components/ui/Button";
import ModalPortal from "./ModalPortal";
import { hasEvidence, normalizeUrl, toWorkspaceRef } from "@/lib/milestone-disputes";
import type { MilestoneEvidence, WorkspaceFileRef } from "@/types/dispute.types";

interface EvidenceDialogProps {
  open: boolean;
  milestoneTitle: string;
  isResubmission?: boolean;
  isSubmitting?: boolean;
  /** Files from the project's Files tab that can be attached */
  workspaceFiles?: WorkspaceFileRef[];
  onClose: () => void;
  onSubmit: (evidence: MilestoneEvidence) => void;
}

const MAX_LINKS = 10;
const MAX_FILES = 10;

export default function EvidenceDialog({
  open,
  milestoneTitle,
  isResubmission = false,
  isSubmitting = false,
  workspaceFiles = [],
  onClose,
  onSubmit,
}: EvidenceDialogProps) {
  const [links, setLinks] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [linkError, setLinkError] = useState("");
  const [comment, setComment] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [fileFilter, setFileFilter] = useState("");

  useEffect(() => {
    if (open) {
      setLinks([]);
      setDraft("");
      setLinkError("");
      setComment("");
      setPicked([]);
      setFileFilter("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isSubmitting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const addLink = () => {
    if (!draft.trim()) return;
    const url = normalizeUrl(draft);
    if (!url) return setLinkError("Enter a valid link, e.g. https://soundcloud.com/your-track");
    if (links.includes(url)) return setLinkError("You've already added that link.");
    if (links.length >= MAX_LINKS) return setLinkError(`You can add up to ${MAX_LINKS} links.`);
    setLinks([...links, url]);
    setDraft("");
    setLinkError("");
  };

  // Include a link typed but not yet added, so it isn't silently dropped.
  const pending = draft.trim() ? normalizeUrl(draft) : null;
  const finalLinks = pending && !links.includes(pending) ? [...links, pending] : links;
  const evidence: MilestoneEvidence = { files: picked.map(toWorkspaceRef), documents: [], links: finalLinks, comment: comment.trim() };
  const valid = hasEvidence(evidence) && !(draft.trim() && !pending);

  const togglePick = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_FILES ? cur : [...cur, id]));
  const visibleFiles = workspaceFiles.filter((f) => f.name.toLowerCase().includes(fileFilter.trim().toLowerCase()));

  const submit = () => {
    if (!valid || isSubmitting) return;
    onSubmit(evidence);
  };

  return (
    <ModalPortal>
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-[3px]"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-dialog-title"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-black/80 border border-white/10 rounded-[24px] p-6 flex flex-col gap-4 backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h3 id="evidence-dialog-title" className="font-raleway font-bold text-[16px] text-white">
              {isResubmission ? "Resubmit for review" : "Submit for review"}
            </h3>
            <p className="font-raleway text-[12px] text-text-muted break-words">{milestoneTitle}</p>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="text-white/50 hover:text-white transition-colors disabled:opacity-50"
          >
            <FiX size={18} />
          </button>
        </div>

        <p className="font-raleway text-[12px] leading-5 text-text-muted">
          Share where the owner can see your delivered work. They&apos;ll review it before payment is released, and
          it auto-releases if they don&apos;t respond in time.
        </p>

        <div className="flex flex-col gap-2">
          <label className="font-raleway font-semibold text-[13px] text-white/70" htmlFor="evidence-link">
            Links to your work
          </label>
          <div className="flex gap-2">
            <input
              id="evidence-link"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setLinkError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
              placeholder="soundcloud.com/..., drive.google.com/..."
              inputMode="url"
              autoComplete="off"
              disabled={isSubmitting}
              className="flex-1 min-w-0 h-11 px-4 bg-white/10 text-white border-2 border-transparent placeholder:text-white/40 hover:border-primary-green focus:border-primary-green rounded-full outline-none text-[13px] transition-all"
            />
            <button
              onClick={addLink}
              disabled={isSubmitting || !draft.trim()}
              aria-label="Add link"
              className="h-11 w-11 shrink-0 rounded-full bg-white/10 border border-white/10 hover:bg-white/15 flex items-center justify-center disabled:opacity-40"
            >
              <FiPlus size={16} className="text-white" />
            </button>
          </div>
          {linkError && <span className="font-raleway text-[12px] text-accent-pink">{linkError}</span>}

          {links.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {links.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-2 bg-white/5 border border-white/5 rounded-xl px-3 py-2"
                >
                  <FiLink size={12} className="text-primary-green shrink-0" />
                  <span className="flex-1 min-w-0 truncate font-raleway text-[12px] text-white/80">{l}</span>
                  <button
                    onClick={() => setLinks(links.filter((x) => x !== l))}
                    disabled={isSubmitting}
                    aria-label={`Remove ${l}`}
                    className="text-white/40 hover:text-white"
                  >
                    <FiX size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-raleway font-semibold text-[13px] text-white/70">
            Files from this workspace{picked.length ? ` (${picked.length} selected)` : ""}
          </span>
          {workspaceFiles.length === 0 ? (
            <p className="font-raleway text-[12px] leading-5 text-text-muted">
              No files in this workspace yet. Upload your work in the Files tab, then come back to attach it.
            </p>
          ) : (
            <>
              {workspaceFiles.length > 5 && (
                <input
                  value={fileFilter}
                  onChange={(e) => setFileFilter(e.target.value)}
                  placeholder="Filter files"
                  aria-label="Filter workspace files"
                  className="h-9 px-4 bg-white/5 text-white border border-white/10 placeholder:text-white/40 focus:border-primary-green rounded-full outline-none text-[12px]"
                />
              )}
              <ul className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                {visibleFiles.length === 0 && (
                  <li className="font-raleway text-[12px] text-text-muted px-1">No files match.</li>
                )}
                {visibleFiles.map((f) => {
                  const on = picked.includes(f.id);
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => togglePick(f.id)}
                        disabled={isSubmitting}
                        aria-pressed={on}
                        className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 border text-left transition-colors ${
                          on ? "bg-primary-green/10 border-primary-green/30" : "bg-white/5 border-white/5 hover:bg-white/10"
                        }`}
                      >
                        <FiFile size={13} className={on ? "text-primary-green shrink-0" : "text-white/50 shrink-0"} />
                        <span className="flex-1 min-w-0 truncate font-raleway text-[12px] text-white/80">{f.name}</span>
                        {on && <FiCheck size={14} className="text-primary-green shrink-0" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="font-raleway font-semibold text-[13px] text-white/70" htmlFor="evidence-comment">
            Notes for the owner <span className="text-white/40 font-normal">(optional if you added a file or link)</span>
          </label>
          <textarea
            id="evidence-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={isSubmitting}
            maxLength={2000}
            placeholder="What did you deliver? Anything they should know?"
            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-white/20 transition-colors resize-none h-24"
          />
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full border border-white/10 hover:bg-white/5 px-5"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={!valid || isSubmitting}
            className="rounded-full px-6 shadow-btn-primary disabled:opacity-50"
            icon={FiSend}
            iconPosition="left"
          >
            {isSubmitting ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

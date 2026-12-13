"use client";

import React, { useEffect, useState } from "react";
import { FiArrowUp, FiSearch, FiPlus, FiLoader, FiX } from "react-icons/fi";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { useFeedback } from "@/hooks/feedback/useFeedback";
import { getFriendlyMessage } from "@/lib/error-messages";
import type { FeatureRequest, FeatureRequestStatus } from "@/services/feedback.service";

const STATUS_META: Record<FeatureRequestStatus, { label: string; cls: string }> = {
  OPEN: { label: "Open", cls: "bg-white/10 text-white/80" },
  UNDER_REVIEW: { label: "Under review", cls: "bg-primary-blue/20 text-secondary-blue" },
  PLANNED: { label: "Planned", cls: "bg-[#9B59B6]/20 text-[#C39BD3]" },
  IN_PROGRESS: { label: "In progress", cls: "bg-[#FBBC04]/20 text-[#FBBC04]" },
  DONE: { label: "Done", cls: "bg-primary-green/20 text-primary-green" },
  DECLINED: { label: "Declined", cls: "bg-red-500/20 text-red-400" },
};

const FILTERS: { label: string; value?: string }[] = [
  { label: "All" },
  { label: "Open", value: "OPEN,UNDER_REVIEW" },
  { label: "Planned", value: "PLANNED,IN_PROGRESS" },
  { label: "Done", value: "DONE" },
];

const TITLE_MIN = 5;
const TITLE_MAX = 120;
const DESC_MIN = 10;
const DESC_MAX = 3000;
const PAGE_SIZE = 10;

const inputClass =
  "w-full rounded-xl bg-card-glass-dark border border-border-muted/40 px-4 text-white outline-none focus:border-primary-green placeholder:text-white/30";

const authorName = (a?: FeatureRequest["author"]) => {
  if (!a) return "A CollabDen user";
  const full = [a.firstName, a.lastName].filter(Boolean).join(" ");
  return a.displayName || full || "A CollabDen user";
};

export default function FeatureRequestsPanel({ onClose }: { onClose: () => void }) {
  const { useFeatureRequests, useCreateFeatureRequest, useToggleVote } = useFeedback();
  const createMutation = useCreateFeatureRequest();
  const voteMutation = useToggleVote();

  const [sort, setSort] = useState<"top" | "new">("top");
  const [filter, setFilter] = useState(0);
  const [mine, setMine] = useState(false);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [formStatus, setFormStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [sort, filter, mine, q]);

  const { data, isLoading, isError, error, refetch } = useFeatureRequests({
    sort,
    status: FILTERS[filter].value,
    q: q || undefined,
    mine,
    page,
    limit: PAGE_SIZE,
  });

  const items = data?.featureRequests ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;
  const totalItems = data?.pagination?.total ?? items.length;

  const formValid = title.trim().length >= TITLE_MIN && description.trim().length >= DESC_MIN;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formValid) return;
    setFormStatus(null);
    try {
      await createMutation.mutateAsync({ title: title.trim(), description: description.trim() });
      setTitle("");
      setDescription("");
      setShowForm(false);
      setSort("new");
      setFilter(0);
      setMine(false);
      setSearch("");
      setPage(1);
      setFormStatus({ tone: "success", text: "Thanks! Your idea is posted and has your vote." });
    } catch (err) {
      setFormStatus({ tone: "error", text: getFriendlyMessage(err, "featureRequests.create") });
    }
  };

  const handleVote = async (f: FeatureRequest) => {
    setVoteError(null);
    try {
      await voteMutation.mutateAsync({ id: f.id, vote: !f.hasVoted });
    } catch (err) {
      setVoteError(getFriendlyMessage(err, "featureRequests.vote"));
    }
  };

  const chip = (active: boolean) =>
    `px-4 py-1.5 rounded-full text-[14px] font-medium border transition-colors ${
      active ? "bg-primary-green/20 border-primary-green/60 text-primary-green" : "border-white/15 text-white/60 hover:text-white"
    }`;

  return (
    <div className="w-full scroll-mt-24 bg-card-glass-bg border border-border-muted/30 rounded-[28px] sm:rounded-[35px] p-5 sm:p-8 flex flex-col gap-5 animate-in slide-in-from-bottom-6 duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-raleway font-semibold text-xl sm:text-[22px] text-white">Feature Requests</h2>
          <p className="text-[14px] text-white/50">Vote for ideas you want, or suggest your own.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-2 text-white/60 hover:text-white">
          <FiX size={20} />
        </button>
      </div>

      {formStatus && !showForm && (
        <p
          role={formStatus.tone === "error" ? "alert" : "status"}
          className={`text-[14px] ${formStatus.tone === "success" ? "text-primary-green" : "text-red-400"}`}
        >
          {formStatus.text}
        </p>
      )}

      {showForm ? (
        <form onSubmit={handleCreate} className="flex flex-col gap-4 rounded-2xl bg-black/10 border border-white/10 p-4 sm:p-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fr-title" className="text-[14px] text-white/70">Feature</label>
            <input
              id="fr-title"
              type="text"
              required
              minLength={TITLE_MIN}
              maxLength={TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Shared calendar for projects"
              className={`${inputClass} h-11.25`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fr-desc" className="text-[14px] text-white/70">Details</label>
            <textarea
              id="fr-desc"
              required
              minLength={DESC_MIN}
              maxLength={DESC_MAX}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What would you like to do, and how would it help your work?"
              className={`${inputClass} p-4 resize-none`}
            />
            <span className="text-xs text-white/40 self-end">{description.length}/{DESC_MAX}</span>
          </div>
          {formStatus?.tone === "error" && (
            <p role="alert" className="text-[14px] text-red-400">{formStatus.text}</p>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <Button type="button" variant="outline" onClick={() => { setShowForm(false); setFormStatus(null); }} className="text-white border-white/10 w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending || !formValid} className="bg-primary-green text-white px-6 w-full sm:w-auto">
              {createMutation.isPending ? <FiLoader className="animate-spin m-auto" /> : "Post request"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 h-11.25 rounded-full bg-black/10 border border-white/20 focus-within:border-primary-green flex items-center px-4 gap-2">
              <FiSearch className="text-white/50 shrink-0" size={18} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search requests"
                className="flex-1 bg-transparent outline-none text-[14px] text-white placeholder:text-white/40"
              />
            </div>
            <Button type="button" onClick={() => { setShowForm(true); setFormStatus(null); }} className="bg-primary-green text-white px-5 flex items-center justify-center gap-2">
              <FiPlus size={18} /> Suggest a feature
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((f, i) => (
              <button key={f.label} type="button" onClick={() => setFilter(i)} className={chip(filter === i)}>
                {f.label}
              </button>
            ))}
            <span className="hidden sm:block w-px h-5 bg-white/15 mx-1" />
            <button type="button" onClick={() => setMine((m) => !m)} className={chip(mine)} aria-pressed={mine}>
              My requests
            </button>
            <span className="flex-1" />
            <button type="button" onClick={() => setSort("top")} className={chip(sort === "top")}>Top</button>
            <button type="button" onClick={() => setSort("new")} className={chip(sort === "new")}>Newest</button>
          </div>
        </div>
      )}

      {voteError && (
        <p role="alert" className="text-[14px] text-red-400">{voteError}</p>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-2 border-primary-green/30 border-t-primary-green rounded-full animate-spin" />
        </div>
      ) : isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-accent-red-alt/40 bg-accent-red-alt/10 px-4 py-3 text-sm text-accent-red-alt">
          <span>{getFriendlyMessage(error, "featureRequests.load")}</span>
          <button onClick={() => refetch()} className="self-start sm:self-auto underline font-medium">Try again</button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-center text-white/50 text-[15px] py-8">
          {q || mine || filter ? "No requests match those filters." : "No feature requests yet. Be the first to suggest one."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((f) => {
            const meta = STATUS_META[f.status] ?? STATUS_META.OPEN;
            const closed = f.status === "DONE" || f.status === "DECLINED";
            const pending = voteMutation.isPending && voteMutation.variables?.id === f.id;
            return (
              <li key={f.id} className="flex gap-4 rounded-2xl bg-black/10 border border-white/10 p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => handleVote(f)}
                  disabled={(closed && !f.hasVoted) || pending}
                  aria-pressed={f.hasVoted}
                  aria-label={f.hasVoted ? "Remove your vote" : "Vote for this request"}
                  title={closed && !f.hasVoted ? "Voting is closed" : undefined}
                  className={`shrink-0 w-14 h-16 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors disabled:opacity-50 ${
                    f.hasVoted
                      ? "bg-primary-green/20 border-primary-green/60 text-primary-green"
                      : "border-white/20 text-white/70 hover:border-primary-green/50"
                  }`}
                >
                  <FiArrowUp size={18} />
                  <span className="text-[15px] font-semibold">{f.voteCount}</span>
                </button>

                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[16px] font-semibold text-white break-words">{f.title}</h3>
                    <span className={`text-[12px] font-medium px-2.5 py-0.5 rounded-full ${meta.cls}`}>{meta.label}</span>
                  </div>
                  <p className="text-[14px] text-white/70 leading-6 whitespace-pre-line break-words line-clamp-4">
                    {f.description}
                  </p>
                  {f.adminNote && (
                    <p className="text-[13px] text-white/80 rounded-xl bg-white/5 border border-white/10 px-3 py-2">
                      <span className="font-semibold">From the team: </span>
                      {f.adminNote}
                    </p>
                  )}
                  <div className="flex items-center gap-2 text-[13px] text-white/50">
                    <Avatar name={authorName(f.author)} src={f.author?.avatarUrl || undefined} className="w-6 h-6 text-[10px]" />
                    <span className="truncate">{authorName(f.author)}</span>
                    <span>·</span>
                    <span>{new Date(f.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
          currentItemsCount={items.length}
          totalItems={totalItems}
          itemName="requests"
        />
      )}
    </div>
  );
}

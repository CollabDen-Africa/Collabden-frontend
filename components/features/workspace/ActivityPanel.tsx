"use client";

import React, { useEffect, useState } from "react";
import { FiX, FiCheckCircle, FiFileText, FiMessageSquare, FiUser, FiActivity, FiCheck } from "react-icons/fi";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useClearProjectActivities } from "@/hooks/projects/useClearProjectActivities";
import { getFriendlyMessage } from "@/lib/error-messages";

interface ActivityPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

// Helper to format timestamps into relative time (e.g., "2h ago")
const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

// Helper to dynamically style icons based on the action type
const getActionConfig = (action: string) => {
  const lowerAction = action.toLowerCase();
  
  if (lowerAction.includes("escrow") || lowerAction.includes("payment") || lowerAction.includes("fund")) {
    return { icon: FiCheckCircle, color: "text-primary-green", bg: "bg-primary-green/10" };
  }
  if (lowerAction.includes("agreement") || lowerAction.includes("file") || lowerAction.includes("upload") || lowerAction.includes("sign")) {
    return { icon: FiFileText, color: "text-secondary-blue", bg: "bg-primary-blue/10" };
  }
  if (lowerAction.includes("message") || lowerAction.includes("comment")) {
    return { icon: FiMessageSquare, color: "text-accent-pink", bg: "bg-accent-pink/10" };
  }
  if (lowerAction.includes("collaborator") || lowerAction.includes("invite") || lowerAction.includes("user")) {
    return { icon: FiUser, color: "text-accent-yellow", bg: "bg-accent-yellow/10" };
  }
  
  return { icon: FiActivity, color: "text-white/60", bg: "bg-white/5" };
};

export default function ActivityPanel({ isOpen, onClose }: ActivityPanelProps) {
  const { projectDetails, activeProject } = useWorkspace();
  
  // Fallback to activeProject if projectDetails hasn't loaded yet
  const activities = projectDetails?.activities || activeProject?.activities || [];
  const projectId: string = projectDetails?.id || activeProject?.id || "";

  const clearMutation = useClearProjectActivities(projectId);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmAll, setConfirmAll] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  const resetClearUi = () => {
    setSelectMode(false);
    setSelected(new Set());
    setConfirmAll(false);
    setClearError(null);
  };

  // Start fresh when the panel closes or the user switches project
  useEffect(() => {
    if (!isOpen) resetClearUi();
  }, [isOpen]);
  useEffect(() => {
    resetClearUi();
  }, [projectId]);

  const toggleSelected = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allSelected = activities.length > 0 && selected.size === activities.length;

  const handleClearSelected = async () => {
    if (!selected.size || !projectId) return;
    setClearError(null);
    try {
      const ids = Array.from(selected);
      // The API accepts at most 100 ids per request
      for (let i = 0; i < ids.length; i += 100) {
        await clearMutation.mutateAsync({ ids: ids.slice(i, i + 100) });
      }
      resetClearUi();
    } catch (err) {
      setClearError(getFriendlyMessage(err, "activities.clear"));
    }
  };

  const handleClearAll = async () => {
    if (!projectId) return;
    setClearError(null);
    try {
      await clearMutation.mutateAsync({ all: true });
      resetClearUi();
    } catch (err) {
      setClearError(getFriendlyMessage(err, "activities.clear"));
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/60 z-90 lg:hidden backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
      />

      <aside className="fixed inset-y-0 right-0 z-100 w-[85vw] sm:w-80.5 bg-card-glass-dark border-l border-white/10 p-[26px_17px] shadow-2xl animate-in slide-in-from-right-8 duration-300 flex flex-col shrink-0 lg:sticky lg:top-6 lg:inset-auto lg:z-auto lg:w-80.5 lg:h-auto lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto  lg:rounded-[30px] lg:shadow-none custom-scrollbar">
        
        <div className="flex lg:hidden justify-between items-center mb-6 px-2 shrink-0">
          <h2 className="font-sans font-medium text-[18px] text-white">Activity</h2>
          <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors">
            <FiX size={20} className="text-white" />
          </button>
        </div>

        <h2 className="hidden lg:block font-sans font-medium text-[16px] leading-4.75 text-white text-center mt-1 mb-8 shrink-0">
          Activity
        </h2>
        
        {activities.length > 0 && (
          <div className="flex flex-col gap-2 mb-4 px-1 shrink-0">
            {selectMode ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(allSelected ? new Set() : new Set(activities.map((a: any) => a.id)))}
                  className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 text-[11px] font-sans font-medium hover:bg-white/10 transition-colors"
                >
                  {allSelected ? "Deselect all" : "Select all"}
                </button>
                <button
                  type="button"
                  onClick={handleClearSelected}
                  disabled={!selected.size || clearMutation.isPending}
                  className="px-3 py-1 rounded-full bg-accent-red/15 border border-accent-red/30 text-accent-red-alt text-[11px] font-sans font-semibold hover:bg-accent-red/25 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {clearMutation.isPending ? "Clearing…" : `Clear (${selected.size})`}
                </button>
                <button
                  type="button"
                  onClick={resetClearUi}
                  className="px-3 py-1 rounded-full text-white/50 text-[11px] font-sans font-medium hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : confirmAll ? (
              <div className="flex flex-col gap-2 rounded-xl bg-accent-red/10 border border-accent-red/25 p-3">
                <span className="font-sans text-[12px] text-white/80">
                  Clear all {activities.length} activities from your feed? Other members will still see them.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={clearMutation.isPending}
                    className="px-3 py-1 rounded-full bg-accent-red/20 border border-accent-red/40 text-accent-red-alt text-[11px] font-sans font-semibold hover:bg-accent-red/30 transition-colors disabled:opacity-50"
                  >
                    {clearMutation.isPending ? "Clearing…" : "Yes, clear all"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAll(false)}
                    disabled={clearMutation.isPending}
                    className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/60 text-[11px] font-sans font-medium hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectMode(true)}
                  className="text-white/50 hover:text-white text-[11px] font-sans font-medium transition-colors"
                >
                  Select
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAll(true)}
                  className="text-white/50 hover:text-accent-red-alt text-[11px] font-sans font-medium transition-colors"
                >
                  Clear all
                </button>
              </div>
            )}
            {clearError && <span className="font-sans text-[11px] text-red-400">{clearError}</span>}
          </div>
        )}

        <div className="flex-1 flex flex-col w-full overflow-y-auto custom-scrollbar pr-1 pb-6 lg:pb-2">
          {activities.length === 0 ? (
            <div className="flex-1 flex flex-col justify-center items-center text-center">
              <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3">
                <FiActivity size={20} className="text-white/20" />
              </div>
              <p className="text-white/40 text-[13px] font-sans">No recent activity recorded.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {activities.map((activity: any) => {
                const { icon: Icon, color, bg } = getActionConfig(activity.action);
                
                return (
                  <div
                    key={activity.id}
                    onClick={selectMode ? () => toggleSelected(activity.id) : undefined}
                    className={`flex gap-3.5 items-start ${selectMode ? "cursor-pointer" : ""}`}
                  >
                    {selectMode && (
                      <div
                        className={`mt-2 w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          selected.has(activity.id) ? "bg-primary-green border-primary-green" : "bg-white/10 border-white/20"
                        }`}
                        aria-label="Select activity"
                      >
                        {selected.has(activity.id) && <FiCheck className="text-white" size={12} strokeWidth={3} />}
                      </div>
                    )}
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                      <Icon size={16} className={color} />
                    </div>
                    <div className="flex flex-col gap-1 pt-0.5 min-w-0">
                      <span className="font-raleway font-bold text-[13px] text-white leading-tight capitalize">
                        {activity.action.replace(/_/g, ' ')}
                      </span>
                      {activity.details && (
                        <span className="font-sans font-medium text-[12px] text-white/60 leading-relaxed">
                          {activity.details}
                        </span>
                      )}
                      <span className="font-sans font-semibold text-[10px] text-white/30 mt-1 uppercase tracking-wider">
                        {formatTimeAgo(activity.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </aside>
    </>
  );
}
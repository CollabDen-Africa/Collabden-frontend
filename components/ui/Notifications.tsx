"use client";

import Link from 'next/link';
import React, { useState, useRef, useEffect } from 'react';
import { LuBell } from "react-icons/lu";
import NotificationItem from '@/components/layout/NotificationsItem';
import OnboardingTooltip from './Tooltip';
import { useNotifications } from '@/hooks/notifications/useNotifications';
import type { Notification } from '@/types/api.types';
import { useQueryClient } from "@tanstack/react-query";
import { getFriendlyMessage } from "@/lib/error-messages";

interface NotificationBellProps {
  isOpenExternally?: boolean;
  onToggle?: () => void;
  currentStep?: number;
  setStep?: (s: number) => void;
  onSkip?: () => void;
}

export default function NotificationBell({
  isOpenExternally,
  onToggle,
  currentStep,
  setStep,
  onSkip
}: NotificationBellProps) {

  const queryClient = useQueryClient();
  const { useAllNotifications, useMarkOneRead, useMarkAllRead, useClearNotifications } = useNotifications();
  const { data: notifications = [], isLoading } = useAllNotifications();
  const markOneReadMutation = useMarkOneRead();
  const markAllReadMutation = useMarkAllRead();
  const clearMutation = useClearNotifications();
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  const [internalOpen, setInternalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isOpen = isOpenExternally !== undefined ? isOpenExternally : internalOpen;
  const setIsOpen = onToggle || setInternalOpen;

  const unreadCount = notifications.filter((n: Notification) => !n.isRead).length;

  const handleMarkRead = async (id: string) => {
    try {
      await markOneReadMutation.mutateAsync(id);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleClearAll = async () => {
    setClearError(null);
    try {
      await clearMutation.mutateAsync({ all: true });
      setConfirmClear(false);
    } catch (err) {
      setClearError(getFriendlyMessage(err, 'notifications.clear'));
    }
  };

  // Closing the dropdown resets the confirmation
  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setClearError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        if (isOpenExternally === undefined) setInternalOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpenExternally]);

  return (
    <div ref={dropdownRef} className="relative z-60">

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative w-13 h-13 rounded-full flex items-center justify-center transition-colors ${isOpen ? 'bg-card-glass-bg' : 'bg-card-glass-dark hover:bg-card-glass-active'
          }`}
      >
        <LuBell className="w-5 h-5 text-foreground" />
        {unreadCount > 0 && (
          <div className="absolute top-3.25 right-3.5 w-1.75 h-1.75 bg-accent-red rounded-full" />
        )}
      </button>

      {isOpen && (
        <div className="max-lg:fixed max-lg:top-25 max-lg:left-4.5 max-lg:right-4.5 max-lg:w-auto max-lg:max-w-125 max-lg:mx-auto lg:absolute lg:top-[calc(100%+24px)] lg:right-0 lg:w-103.25 bg-popover border border-white/10 shadow-[0_25px_50px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.15)] backdrop-blur-md rounded-[30px] p-5 sm:p-7 z-100 flex flex-col gap-8 max-h-[80vh] overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">

          <div className="flex justify-between items-center w-full">
            <h2 className="font-semibold text-[18px] leading-5.25 text-foreground">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <div className="bg-accent-red px-2.5 py-1 rounded-[30px] flex items-center justify-center">
                <span className="font-semibold text-[10px] leading-3 text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)]">
                  {unreadCount} new
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 overflow-y-auto min-h-0 max-h-80 custom-scrollbar">
            {isLoading ? (
              <div className="flex items-center justify-center py-6">
                <div className="w-5 h-5 border-2 border-foreground/20 border-t-primary-green rounded-full animate-spin" />
              </div>
            ) : notifications.length > 0 ? (
              notifications.map((notif) => (
                <NotificationItem
                  key={notif.id}
                  {...notif}
                  onMarkRead={handleMarkRead}
                />
              ))
            ) : (
              <p className="text-foreground/40 text-sm text-center py-4 italic">
                You&apos;re all caught up!
              </p>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="w-full text-center font-semibold text-[16px] leading-4.75 text-primary-green hover:opacity-80 transition-opacity"
            >
              Mark all as read
            </button>
          )}

          {notifications.length > 0 && (
            confirmClear ? (
              <div role="alertdialog" className="w-full flex flex-col gap-2 rounded-2xl bg-white/5 border border-white/10 px-4 py-3">
                <span className="text-[14px] text-foreground">
                  Clear all {notifications.length} notifications? This can&apos;t be undone.
                </span>
                <div className="flex items-center justify-end gap-4">
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="text-[14px] font-medium text-text-muted hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleClearAll}
                    disabled={clearMutation.isPending}
                    className="text-[14px] font-semibold text-accent-red-alt hover:opacity-80 disabled:opacity-50 transition-opacity"
                  >
                    {clearMutation.isPending ? 'Clearing...' : 'Yes, clear all'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="w-full text-center font-medium text-[14px] leading-4.75 text-text-muted hover:text-white transition-colors"
              >
                Clear all
              </button>
            )
          )}
          {clearError && (
            <p role="alert" className="text-[13px] text-accent-red-alt text-center">{clearError}</p>
          )}

          {/* Link to the full page */}
          <div className="pt-2 mt-2 border-t border-white/10 w-full">
            <Link 
              href="/notifications" 
              onClick={() => setIsOpen(false)} // Close the dropdown when they navigate away
              className="block w-full text-center font-medium text-[14px] leading-4.75 text-text-muted hover:text-white transition-colors"
            >
              View all notifications
            </Link>
          </div>

        </div>
      )}

      {/* STEP 5 ANCHOR */}
      {currentStep === 5 && (
        <OnboardingTooltip
          step={5}
          title="Stay in the loop"
          description="Get updates on activity, messages, and project changes"
          onNext={() => setStep?.(6)}
          onSkip={() => onSkip?.()}
          direction="left-of"
          arrowOffset="40px"
        />
      )}
      
    </div>
  );
}
"use client";

import React, { useEffect, useState } from "react";
import { FiMonitor, FiSmartphone, FiTablet, FiX } from "react-icons/fi";

export default function ProfileSettingsActivity() {
  const [currentSession, setCurrentSession] = useState({
    device: "Current Device",
    browser: "Web Browser",
    icon: FiMonitor,
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent;
      let device = "Desktop";
      let icon = FiMonitor;

      if (/iPhone|iPad|iPod|Android/i.test(ua)) {
        device = /iPad/i.test(ua) ? "Tablet" : "Mobile Device";
        icon = /iPad/i.test(ua) ? FiTablet : FiSmartphone;
      } else if (/Mac/i.test(ua)) {
        device = "Mac Workstation";
      } else if (/Win/i.test(ua)) {
        device = "Windows Workstation";
      }

      let browserName = "Web Browser";
      if (ua.includes("Chrome")) browserName = "Chrome";
      else if (ua.includes("Safari")) browserName = "Safari";
      else if (ua.includes("Firefox")) browserName = "Firefox";
      else if (ua.includes("Edg")) browserName = "Edge";

      setCurrentSession({
        device,
        browser: `${browserName} · Active Web Session`,
        icon,
      });
    }
  }, []);

  const SESSIONS = [
    {
      id: 1,
      device: currentSession.device,
      browser: currentSession.browser,
      time: "Active now",
      current: true,
      icon: currentSession.icon,
    },
  ];

  return (
    <div className="flex flex-col w-full flex-1 gap-8.75 animate-in fade-in duration-300 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-1.5 mb-3">
        <h1 className="font-raleway font-semibold text-[26.4px] leading-8.5 text-white">
          Activity & Sessions
        </h1>
        <p className="font-raleway font-normal text-base sm:text-[20.5px] leading-6 sm:leading-7.25 text-text-muted">
          Monitor where you&apos;re signed in and your recent account activity
        </p>
      </div>

      {/* Active Sessions Card */}
      <div className="w-full bg-white/10 border border-white/10 rounded-[35px] flex flex-col backdrop-blur-md overflow-hidden">
        {/* Card Header */}
        <div className="px-5 sm:px-8.75 py-5 sm:py-5.75 border-b-[1.6px] border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="font-raleway font-medium text-lg sm:text-[20.5px] text-white">
            Active Sessions
          </span>
          <button className="self-start sm:self-auto font-inter font-medium text-[15px] sm:text-[17.6px] text-accent-red-alt hover:text-red-400 transition-colors">
            Sign Out All Other Devices
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex flex-col">
          {SESSIONS.map((session, index) => {
            const Icon = session.icon;
            const isLast = index === SESSIONS.length - 1;

            return (
              <div
                key={session.id}
                className={`flex flex-row items-center justify-between gap-3 px-5 sm:px-8.75 py-5 sm:py-5.75 ${
                  !isLast ? "border-b-[1.6px] border-white/5" : ""
                }`}
              >
                <div className="flex items-center gap-4 sm:gap-[23.5px] min-w-0">
                  {/* Device Icon */}
                  <div
                    className={`w-12 h-12 sm:w-[58.6px] sm:h-[58.6px] rounded-[18px] sm:rounded-[23.5px] flex items-center justify-center shrink-0 border ${
                      session.current
                        ? "bg-primary-green/20 border-primary-green/50 text-primary-green"
                        : "bg-black/50 border-border-muted/50 text-white"
                    }`}
                  >
                    <Icon size={24} />
                  </div>

                  {/* Session Details */}
                  <div className="flex flex-col min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-0.75">
                      <span className="font-raleway font-medium text-lg sm:text-[20.5px] text-white">
                        {session.device}
                      </span>
                      {session.current && (
                        <div className="bg-primary-green/30 border border-primary-green rounded-full px-2.5 py-0.5 flex items-center justify-center shrink-0">
                          <span className="font-raleway text-[10px] tracking-wider text-white/75">
                            Current
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="font-raleway font-normal text-[14px] sm:text-[17.6px] text-white/50 break-words">
                      {session.browser}
                    </span>
                    <span className="font-raleway font-normal text-[14.7px] text-white/50 mt-0.5">
                      {session.time}
                    </span>
                  </div>
                </div>

                {!session.current && (
                  <button className="w-10.25 h-10.25 border-[1.6px] border-accent-red-alt/30 rounded-[17.6px] flex items-center justify-center group hover:bg-accent-red-alt/10 transition-colors shrink-0">
                    <FiX
                      size={19}
                      className="text-accent-red-alt group-hover:text-red-400"
                    />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full bg-white/10 border border-white/10 rounded-[35px] flex flex-col backdrop-blur-md overflow-hidden mt-4">
        {/* Card Header */}
        <div className="px-5 sm:px-8.75 py-5 sm:py-5.75 border-b-[1.6px] border-white/5">
          <span className="font-raleway font-medium text-lg sm:text-[20.5px] text-white/90">
            Activity Log
          </span>
        </div>

        {/* Log List */}
        <div className="flex flex-col py-6 px-5 sm:px-8.75 text-white/50 text-sm">
          No recent security events logged for this session.
        </div>
      </div>
    </div>
  );
}
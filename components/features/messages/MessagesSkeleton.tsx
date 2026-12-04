"use client";

import React from "react";

interface MessagesSkeletonProps {
  count?: number;
  className?: string;
}

const BUBBLE_WIDTHS = ["w-48", "w-64", "w-40", "w-56", "w-72", "w-44"];

export default function MessagesSkeleton({
  count = 6,
  className = "",
}: MessagesSkeletonProps) {
  return (
    <div
      className={`flex flex-col gap-5 px-1 sm:px-2 py-4 animate-pulse ${className}`}
      aria-label="Loading messages"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, i) => {
        const isMe = i % 2 === 1;
        const widthClass = BUBBLE_WIDTHS[i % BUBBLE_WIDTHS.length];
        const twoLines = i % 3 === 0;
        return (
          <div
            key={i}
            className={`flex items-end gap-3 max-w-[85%] sm:max-w-[70%] ${
              isMe ? "ml-auto flex-row-reverse" : "mr-auto"
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-white/10 shrink-0" />
            <div
              className={`flex flex-col gap-1.5 ${
                isMe ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`rounded-[20px] px-4 py-3 ${widthClass} ${
                  isMe
                    ? "bg-white/10 rounded-br-[4px]"
                    : "bg-white/15 rounded-bl-[4px]"
                }`}
              >
                <div className="h-2.5 bg-white/20 rounded-full w-full" />
                {twoLines && (
                  <div className="h-2.5 bg-white/20 rounded-full w-2/3 mt-2" />
                )}
              </div>
              <div className="h-2 bg-white/10 rounded-full w-20" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

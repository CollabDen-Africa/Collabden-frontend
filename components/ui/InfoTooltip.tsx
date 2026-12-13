"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FiInfo } from "react-icons/fi";

interface InfoTooltipProps {
  text: string;
  className?: string;
}

// Hover works on mouse devices (Tailwind's hover: only applies when the device can hover).
// Tap / click / Enter toggles it everywhere, so it also works on phones and tablets.
export default function InfoTooltip({ text, className = "" }: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);

  // Keep the popup inside the screen: measure it without the current shift and nudge it back in.
  const measure = useCallback(() => {
    const el = popRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const baseLeft = rect.left - shift;
    const baseRight = rect.right - shift;
    const margin = 8;
    let next = 0;
    if (baseLeft < margin) next = margin - baseLeft;
    else if (baseRight > window.innerWidth - margin) next = window.innerWidth - margin - baseRight;
    if (Math.abs(next - shift) > 0.5) setShift(next);
  }, [shift]);

  useEffect(() => {
    if (!open) return;
    measure();
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, measure]);

  const toggle = (e: React.SyntheticEvent) => {
    // The icon often sits inside a label or a clickable row: don't trigger that.
    e.preventDefault();
    e.stopPropagation();
    setOpen((v) => !v);
  };

  return (
    <span
      ref={wrapRef}
      className={`relative group inline-flex items-center justify-center ${className}`}
      onMouseEnter={measure}
    >
      <span
        role="button"
        tabIndex={0}
        aria-label="More information"
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") toggle(e);
        }}
        className="inline-flex items-center justify-center p-1.5 -m-1.5 cursor-pointer"
      >
        <FiInfo
          className={`${open ? "text-white" : "text-white/40"} hover:text-white transition-colors`}
          size={14}
        />
      </span>

      {/* Tooltip Popup */}
      <span
        ref={popRef}
        role="tooltip"
        style={{ left: "50%", transform: `translateX(calc(-50% + ${shift}px))` }}
        className={`absolute bottom-full mb-2 block w-max max-w-50 sm:max-w-62.5 bg-popover border border-white/10 text-white/90 text-[12px] leading-relaxed p-3 rounded-xl transition-all z-999 shadow-2xl pointer-events-none text-center ${
          open ? "opacity-100 visible" : "opacity-0 invisible group-hover:opacity-100 group-hover:visible"
        }`}
      >
        {text}
        {/* Down Arrow (stays under the icon even when the popup is nudged) */}
        <span
          style={{ left: `calc(50% - ${shift}px)` }}
          className="absolute top-full -translate-x-1/2 border-[5px] border-transparent border-t-white/10"
        />
        <span
          style={{ left: `calc(50% - ${shift}px)` }}
          className="absolute top-[calc(100%-1px)] -translate-x-1/2 border-[5px] border-transparent border-t-black/95"
        />
      </span>
    </span>
  );
}

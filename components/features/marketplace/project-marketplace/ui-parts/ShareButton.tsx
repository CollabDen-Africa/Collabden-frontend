"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HiShare } from "react-icons/hi";
import { FiCheck, FiLink } from "react-icons/fi";
import { FaShareFromSquare } from "react-icons/fa6";
import {
  canNativeShare,
  copyToClipboard,
  nativeShare,
  shareLinks,
  type ShareTarget,
} from "@/lib/share";

/**
 * Share button for project cards.
 *  - Phones/tablets/Safari/Edge: opens the system share sheet (WhatsApp, Messages, Mail, any installed app).
 *  - Desktop browsers without it: a small menu (Copy link, WhatsApp, X, LinkedIn, Facebook, Telegram, Email).
 */
export default function ShareButton({
  target,
  className = "",
  iconClassName = "",
  iconSize = 14,
}: {
  target: ShareTarget;
  className?: string;
  iconClassName?: string;
  iconSize?: number;
}) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const close = useCallback(() => setOpen(false), []);

  const place = useCallback(() => {
    const b = btnRef.current?.getBoundingClientRect();
    if (!b) return;
    const width = 208;
    const left = Math.min(Math.max(8, b.right - width), window.innerWidth - width - 8);
    const below = b.bottom + 6;
    const height = 290;
    const top = below + height > window.innerHeight ? Math.max(8, b.top - height - 6) : below;
    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  const flashCopied = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // don't trigger the card's onClick
    if (canNativeShare(target)) {
      try {
        await nativeShare(target);
        return;
      } catch {
        /* native sheet failed: fall back to the menu */
      }
    }
    setOpen((v) => !v);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (await copyToClipboard(target.url)) flashCopied();
  };

  const itemClass =
    "w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-white/85 hover:bg-white/10 transition-colors cursor-pointer text-left";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleClick}
        aria-label={`Share ${target.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Share"
        className={`inline-flex items-center justify-center cursor-pointer transition-colors ${className}`}
      >
        {copied ? <FiCheck size={iconSize} className="text-primary-green" /> : <HiShare size={iconSize} className={iconClassName} />}
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            onClick={(e) => e.stopPropagation()}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: 208 }}
            className="z-1000 bg-popover border border-white/10 rounded-xl shadow-xl py-1 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
          >
            <button type="button" role="menuitem" onClick={handleCopy} className={itemClass}>
              {copied ? <FiCheck size={14} className="text-primary-green" /> : <FiLink size={14} className="text-white/60" />}
              <span>{copied ? "Link copied" : "Copy link"}</span>
            </button>
            <div className="my-1 h-px bg-white/10" />
            {shareLinks(target).map((l) => (
              <a
                key={l.key}
                role="menuitem"
                href={l.href}
                target={l.key === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  close();
                }}
                className={itemClass}
              >
                <span className="w-3.5 text-center text-white/50">
                  <FaShareFromSquare size={14} className="text-white/60" />
                </span>
                <span>{l.label}</span>
              </a>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}

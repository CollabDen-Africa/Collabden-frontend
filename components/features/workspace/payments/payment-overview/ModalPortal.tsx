"use client";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renders modals on document.body. Inside a glass panel (backdrop-blur / transform / filter) a
 * `fixed` overlay is positioned against that panel instead of the viewport, so the dimming only
 * covered the panel. A portal escapes that. Also locks page scroll while open.
 */
export default function ModalPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return mounted ? createPortal(children, document.body) : null;
}

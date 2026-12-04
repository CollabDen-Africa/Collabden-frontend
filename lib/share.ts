/**
 * Project sharing helpers.
 */
export const PROJECT_SHARE_PATH = "/marketplace";

export interface ShareTarget {
  title: string;
  text?: string;
  url: string;
}

export const buildProjectShareUrl = (projectId: string | number): string => {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}${PROJECT_SHARE_PATH}?projectId=${encodeURIComponent(String(projectId))}`;
};

export const canNativeShare = (target: ShareTarget): boolean => {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  try {
    return typeof navigator.canShare === "function" ? navigator.canShare(target) : true;
  } catch {
    return false;
  }
};

/** Opens the OS share sheet. Resolves "shared" | "cancelled"; throws only on real failures. */
export const nativeShare = async (target: ShareTarget): Promise<"shared" | "cancelled"> => {
  try {
    await navigator.share(target);
    return "shared";
  } catch (err: any) {
    if (err?.name === "AbortError") return "cancelled";
    throw err;
  }
};

export const copyToClipboard = async (value: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const el = document.createElement("textarea");
    el.value = value;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
};

export const shareLinks = (t: ShareTarget) => {
  const url = encodeURIComponent(t.url);
  const text = encodeURIComponent(t.text ? `${t.text} ${t.url}` : `${t.title} ${t.url}`);
  return [
    { key: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${text}` },
    { key: "x", label: "X (Twitter)", href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(t.title)}&url=${url}` },
    { key: "linkedin", label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
    { key: "facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { key: "telegram", label: "Telegram", href: `https://t.me/share/url?url=${url}&text=${encodeURIComponent(t.title)}` },
    { key: "email", label: "Email", href: `mailto:?subject=${encodeURIComponent(t.title)}&body=${text}` },
  ]; //Very subject to change
};

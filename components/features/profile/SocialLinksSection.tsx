"use client";
import Link from "next/link";
import type { IconType } from "react-icons";
import { FiGlobe } from "react-icons/fi";
import { FaLinkedinIn, FaInstagram, FaBehance, FaDribbble, FaSpotify, FaYoutube, FaXTwitter } from "react-icons/fa6";

interface Platform {
  id: string;
  label: string;
  hosts: string[];
  icon: IconType;
}

// Order here is the display order
const PLATFORMS: Platform[] = [
  { id: "linkedin", label: "LinkedIn", hosts: ["linkedin.com"], icon: FaLinkedinIn },
  { id: "instagram", label: "Instagram", hosts: ["instagram.com"], icon: FaInstagram },
  { id: "twitter", label: "X (Twitter)", hosts: ["twitter.com", "x.com"], icon: FaXTwitter },
  { id: "dribbble", label: "Dribbble", hosts: ["dribbble.com"], icon: FaDribbble },
  { id: "behance", label: "Behance", hosts: ["behance.net"], icon: FaBehance },
  { id: "youtube", label: "YouTube", hosts: ["youtube.com", "youtu.be"], icon: FaYoutube },
  { id: "spotify", label: "Spotify", hosts: ["spotify.com"], icon: FaSpotify },
];

/** Only real http(s) URLs are ever linked: a stored "javascript:..." value is dropped. */
export function parseLink(raw: unknown): URL | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  // Any scheme other than http(s) (javascript:, ftp://, mailto: ...) is rejected outright
  const scheme = value.match(/^([a-z][a-z0-9+.-]*):(?!\d)/i);
  if (scheme && !/^https?$/i.test(scheme[1])) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

const hostOf = (url: URL) => url.hostname.replace(/^www\./, "").toLowerCase();
const matches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** e.g. https://linkedin.com/in/oyinda -> "/in/oyinda"; instagram.com/oyinda -> "@oyinda" */
const handleOf = (platformId: string | null, url: URL) => {
  const path = url.pathname.replace(/\/+$/, "");
  if (!platformId) return `${hostOf(url)}${path}`;
  if (platformId === "linkedin") return path || hostOf(url);
  if (path.split("/").filter(Boolean).length === 1) return `@${path.replace(/^\//, "").replace(/^@/, "")}`;
  return `${hostOf(url)}${path}`;
};

export function resolveLinks(links: unknown[]) {
  const urls = links.map(parseLink).filter((u): u is URL => u !== null);
  const used = new Set<URL>();
  const out: { id: string; label: string; icon: IconType; href: string; handle: string }[] = [];

  // Personal website first (any link that isn't a known platform), as in the design
  const site = urls.find((u) => !PLATFORMS.some((p) => p.hosts.some((h) => matches(hostOf(u), h))));
  if (site) {
    used.add(site);
    out.push({ id: "web", label: "Portfolio", icon: FiGlobe, href: site.href, handle: handleOf(null, site) });
  }
  for (const p of PLATFORMS) {
    const url = urls.find((u) => !used.has(u) && p.hosts.some((h) => matches(hostOf(u), h)));
    if (url) {
      used.add(url);
      out.push({ id: p.id, label: p.label, icon: p.icon, href: url.href, handle: handleOf(p.id, url) });
    }
  }
  return out;
}

export default function SocialLinksSection({ links, isOwnProfile }: { links: unknown[]; isOwnProfile: boolean }) {
  const items = resolveLinks(Array.isArray(links) ? links : []);
  if (!items.length && !isOwnProfile) return null; // nothing to show on someone else's profile

  return (
    <div className="w-full bg-white/5 border border-white/10 rounded-[35px] p-6 flex flex-col backdrop-blur-md">
      <h2 className="font-raleway font-bold text-[18px] text-white mb-4">Social &amp; External Links</h2>
      {items.length === 0 ? (
        <p className="font-raleway text-sm text-white/45 leading-5">
          No links yet.{" "}
          <Link href="/profile-settings" className="text-primary-green hover:underline">
            Add your accounts in Account Settings
          </Link>
          .
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 min-w-0 bg-white/5 border border-white/10 rounded-[14px] px-4 py-3 hover:bg-white/10 transition-colors"
              >
                <Icon className="text-white/60 shrink-0" size={18} />
                <div className="flex flex-col min-w-0">
                  <span className="font-raleway font-semibold text-[13px] text-white leading-4">{item.label}</span>
                  <span className="font-raleway font-normal text-[11px] text-white/40 truncate">{item.handle}</span>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

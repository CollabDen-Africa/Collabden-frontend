/** Platforms a profile can link to, and how to recognise / validate their URLs. */
export type SocialPlatformId =
  | "linkedin" | "instagram" | "behance" | "dribbble" | "spotify" | "youtube" | "twitter" | "web";

/** Host suffixes per platform. "web" is everything that is not one of the others. */
export const PLATFORM_HOSTS: Record<Exclude<SocialPlatformId, "web">, string[]> = {
  linkedin: ["linkedin.com"],
  instagram: ["instagram.com"],
  behance: ["behance.net"],
  dribbble: ["dribbble.com"],
  spotify: ["spotify.com"],
  youtube: ["youtube.com", "youtu.be"],
  twitter: ["x.com", "twitter.com"],
};

export const PLATFORM_EXAMPLES: Record<SocialPlatformId, string> = {
  linkedin: "linkedin.com/in/your-name",
  instagram: "instagram.com/your-handle",
  behance: "behance.net/your-name",
  dribbble: "dribbble.com/your-name",
  spotify: "open.spotify.com/artist/…",
  youtube: "youtube.com/@your-channel",
  twitter: "x.com/your-handle",
  web: "yourwebsite.com",
};

const hostOf = (url: string): string | null => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

const hostMatches = (host: string, suffixes: string[]) =>
  suffixes.some((s) => host === s || host.endsWith(`.${s}`));

/** Which platform a stored URL belongs to. */
export function platformOf(url: string): SocialPlatformId {
  const host = hostOf(url);
  if (!host) return "web";
  for (const [id, suffixes] of Object.entries(PLATFORM_HOSTS)) {
    if (hostMatches(host, suffixes)) return id as SocialPlatformId;
  }
  return "web";
}

export type LinkCheck = { ok: boolean; url?: string;  error?: string };

/** Turn what the person typed into an https URL for that platform, or say what is wrong. */
export function normalizeSocialLink(input: string, platform: SocialPlatformId): LinkCheck {
  let value = input.trim();
  if (!value) return { ok: false, error: "Paste the link to your profile." };
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) {
    return { ok: false, error: "Only http and https links are allowed." };
  }
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  const host = hostOf(value);
  if (!host || !host.includes(".")) return { ok: false, error: "That doesn't look like a valid link." };
  if (platform !== "web" && !hostMatches(host, PLATFORM_HOSTS[platform])) {
    return { ok: false, error: `That isn't a ${PLATFORM_HOSTS[platform][0]} link. Try something like ${PLATFORM_EXAMPLES[platform]}.` };
  }
  if (platform === "web" && platformOf(value) !== "web") {
    return { ok: false, error: "That's a social profile. Use its own card above instead." };
  }
  return { ok: true, url: value };
}

import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

/* -------------------------------------------------------------------------- */
/* Server-side link previews. Fetching a URL the user typed is an SSRF risk:  */
/* every hop is checked, and the address is validated at connect time (inside */
/* the DNS lookup the socket uses), so DNS rebinding can't swap in a private  */
/* address after the check.                                                   */
/* -------------------------------------------------------------------------- */

export interface LinkPreview {
  url: string;
  title: string;
  description: string | null;
  image: string | null;
  siteName: string | null;
  /** true when the page couldn't be read, so only the domain is known */
  fallback?: boolean;
}

export class PreviewError extends Error {
  constructor(public code: "invalid_url" | "blocked") {
    super(code);
  }
}

const MAX_BYTES = 512 * 1024;
const TOTAL_TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 3;

const blocked = new net.BlockList();
for (const [net4, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(net4, prefix, "ipv4");
for (const [net6, prefix] of [
  ["::", 128], ["::1", 128], ["64:ff9b::", 96], ["100::", 64],
  ["2001:db8::", 32], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) blocked.addSubnet(net6, prefix, "ipv6");

export function isBlockedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return blocked.check(ip, "ipv4");
  if (family === 6) return blocked.check(ip, "ipv6");
  return true; // not an IP at all: refuse
}

/** DNS lookup the socket uses: refuses to connect when any resolved address is non-public. */
export const safeLookup = (hostname: string, options: any, callback: any) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    const list = addresses as unknown as dns.LookupAddress[]; // `all: true` always yields an array
    if (!list.length || list.some((a) => isBlockedIp(a.address))) return callback(new Error("blocked address"));
    if (options?.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

/** Parses and validates a user-supplied URL. Throws PreviewError. */
export function parseTarget(raw: string, base?: URL): URL {
  let url: URL;
  try {
    const value = raw.trim();
    // any scheme other than http(s) (javascript:, ftp://, file://, mailto: ...) is rejected; "host:443" is not a scheme
    const scheme = /^([a-z][a-z0-9+.-]*):(\/\/|(?!\d))/i.exec(value);
    if (!base && scheme && !/^https?$/i.test(scheme[1])) throw new Error();
    url = base ? new URL(value, base) : new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    throw new PreviewError("invalid_url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new PreviewError("invalid_url");
  if (url.username || url.password) throw new PreviewError("invalid_url");
  if (url.port && url.port !== "80" && url.port !== "443") throw new PreviewError("blocked");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && isBlockedIp(host)) throw new PreviewError("blocked");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new PreviewError("blocked");
  }
  return url;
}

interface Hop { status: number; location?: string; body: string }

function fetchOnce(url: URL, lookup: any): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    let settled = false;
    const done = (fn: () => void) => { if (!settled) { settled = true; fn(); } };
    const req = lib.request(
      url,
      {
        method: "GET",
        lookup,
        signal: AbortSignal.timeout(TOTAL_TIMEOUT_MS),
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; LinkPreviewBot/1.0)",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "en",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return done(() => resolve({ status, location: String(res.headers.location || ""), body: "" }));
        }
        if (status >= 400 || !/text\/html|application\/xhtml\+xml/i.test(String(res.headers["content-type"] || ""))) {
          res.destroy();
          return done(() => reject(new Error("unreadable")));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        const finish = () => done(() => resolve({ status, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("data", (c: Buffer) => {
          size += c.length;
          chunks.push(c);
          if (size > MAX_BYTES) { res.destroy(); finish(); } // the <head> is all we need
        });
        res.on("end", finish);
        res.on("error", (e) => done(() => reject(e)));
      }
    );
    req.on("error", (e) => done(() => reject(e)));
    req.end();
  });
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10) || 32))
    .replace(/&([a-z]+);/gi, (m, n) => entities[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();

export function parseMeta(html: string, pageUrl: URL): Omit<LinkPreview, "url"> {
  const end = html.search(/<\/head>/i);
  const head = end > 0 ? html.slice(0, end) : html.slice(0, 100_000);
  const meta: Record<string, string> = {};
  for (const m of head.matchAll(/<meta\s[^>]*>/gi)) {
    const tag = m[0];
    const key = /(?:property|name)\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(tag);
    const val = /content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
    const k = (key?.[1] ?? key?.[2])?.toLowerCase();
    const v = val?.[1] ?? val?.[2];
    if (k && v && !(k in meta)) meta[k] = decode(v);
  }
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1];
  const host = pageUrl.hostname.replace(/^www\./, "");
  const title = (meta["og:title"] || meta["twitter:title"] || (titleTag ? decode(titleTag) : "") || host).slice(0, 140);
  const description = (meta["og:description"] || meta["twitter:description"] || meta["description"] || "").slice(0, 300) || null;

  let image: string | null = null;
  const imgRaw = meta["og:image"] || meta["og:image:url"] || meta["twitter:image"] || meta["twitter:image:src"];
  if (imgRaw) {
    try {
      const u = new URL(imgRaw, pageUrl);
      if (u.protocol === "http:" || u.protocol === "https:") image = u.href;
    } catch { /* ignore a bad image URL */ }
  }
  return { title, description, image, siteName: (meta["og:site_name"] || host).slice(0, 80) };
}

export async function fetchPreview(rawUrl: string, opts: { lookup?: any } = {}): Promise<LinkPreview> {
  const lookup = opts.lookup ?? safeLookup;
  let url = parseTarget(rawUrl); // throws PreviewError for bad / private targets
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetchOnce(url, lookup);
      if (res.status >= 300 && res.status < 400) {
        if (!res.location) break;
        url = parseTarget(res.location, url); // every redirect target is validated again
        continue;
      }
      return { url: url.href, ...parseMeta(res.body, url) };
    }
  } catch (e) {
    if (e instanceof PreviewError) throw e;
    // unreachable / not a web page: let the user still add the link, with just the domain
  }
  const host = url.hostname.replace(/^www\./, "");
  return { url: url.href, title: host, description: null, image: null, siteName: host, fallback: true };
}

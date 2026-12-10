import { NextRequest, NextResponse } from "next/server";
import { fetchPreview, PreviewError } from "@/lib/link-preview";

export const runtime = "nodejs"; 
export const dynamic = "force-dynamic";

type Result =
  | { ok: true; preview: unknown }
  | { ok: false; code: string; status: number };

const OK_TTL_MS = 60 * 60 * 1000;
const ERR_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX = 500;
const cache = new Map<string, { at: number; ttl: number; result: Result }>();
const inflight = new Map<string, Promise<Result>>();

const LIMIT = 30; // uncached lookups per IP per minute
const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

function readCache(key: string): Result | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > entry.ttl) {
    cache.delete(key);
    return null;
  }
  return entry.result;
}

function writeCache(key: string, result: Result) {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), ttl: result.ok ? OK_TTL_MS : ERR_TTL_MS, result });
}

async function resolve(target: string): Promise<Result> {
  try {
    return { ok: true, preview: await fetchPreview(target) };
  } catch (e) {
    if (e instanceof PreviewError) return { ok: false, code: e.code, status: 400 };
    return { ok: false, code: "unreachable", status: 502 };
  }
}

// Narrow with "in" (works with or without strictNullChecks; narrowing on result.ok does not without it)
const respond = (result: Result) =>
  "preview" in result
    ? NextResponse.json(result.preview, { headers: { "Cache-Control": "private, max-age=3600" } })
    : NextResponse.json({ error: result.code }, { status: result.status });

export async function GET(req: NextRequest) {
  // Only our own pages may call this (browsers send Sec-Fetch-Site)
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const target = req.nextUrl.searchParams.get("url")?.trim();
  if (!target || target.length > 2048) return NextResponse.json({ error: "invalid_url" }, { status: 400 });

  const cached = readCache(target);
  if (cached) return respond(cached);

  const pending = inflight.get(target);
  if (pending) return respond(await pending);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const job = resolve(target).then((result) => {
    writeCache(target, result);
    return result;
  });
  inflight.set(target, job);
  try {
    return respond(await job);
  } finally {
    inflight.delete(target);
  }
}
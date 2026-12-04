import { splitHighlight } from "@/lib/search-results";

/** Renders text with matches wrapped in <mark>. No innerHTML, so user content stays inert. */
export default function Highlight({ text, query }: { text?: string | null; query: string }) {
  if (!text) return null;
  return (
    <>
      {splitHighlight(text, query).map((p, i) =>
        p.match ? (
          <mark key={i} className="bg-primary-green/20 text-primary-green rounded-[3px] px-0.5">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        )
      )}
    </>
  );
}

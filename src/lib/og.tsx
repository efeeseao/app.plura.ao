import { ImageResponse } from "next/og";

import { MARK_PATHS } from "@/components/brand/logo";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shortens a text to what fits on the card, at a word. */
function fit(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) {
    return clean;
  }
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${space > max * 0.6 ? cut.slice(0, space) : cut}…`;
}

interface Card {
  /** A small line above the title: what kind of page this is. */
  eyebrow: string;
  title: string;
  text?: string;
}

/**
 * The picture shown when a link to Plura is shared: Soft Ivory text on
 * Midnight Blue, with the mark. Drawn here, so it never depends on a
 * picture someone uploaded.
 */
export function ogCard({ eyebrow, title, text }: Card, maxAge = 86_400): ImageResponse {
  const heading = fit(title, 70);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#17243A",
        color: "#F4F1EA",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="64" height="64" viewBox="0 0 64 64">
          <path d={MARK_PATHS.first} fill="#F4F1EA" />
          <path d={MARK_PATHS.second} fill="#F4F1EA" />
          <path d={MARK_PATHS.link} fill="#B9E769" />
        </svg>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>Plura</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: "#B9E769",
          }}
        >
          {fit(eyebrow, 48)}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: heading.length > 36 ? 68 : 88,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          {heading}
        </div>
        {text && (
          <div style={{ display: "flex", fontSize: 34, lineHeight: 1.3, color: "#C9CED8" }}>
            {fit(text, 130)}
          </div>
        )}
      </div>
      <div style={{ display: "flex", fontSize: 26, color: "#A4AEBE" }}>
        Produtos digitais feitos em Angola e pela diáspora
      </div>
    </div>,
    {
      ...OG_SIZE,
      headers: { "Cache-Control": `public, max-age=${maxAge}, stale-while-revalidate=604800` },
    },
  );
}

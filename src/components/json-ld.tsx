import { serializeJsonLd } from "@/lib/seo";

/** Structured data for search engines and assistants: what the page is about, in their vocabulary. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

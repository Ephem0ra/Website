import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductWorld } from "@/components/ProductWorld";
import { EvidenceStamp } from "@/components/EvidenceStamp";
import { products } from "@/lib/products";
import { details } from "@/lib/product-detail";
import { siteUrl } from "@/lib/site"; // task-22 M2 (lead-GO): zentrale OG-Bild-URL

export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = products.find((x) => x.id === id);
  if (!p) return {};
  const title = `${p.name} — EPHEMØRA`;
  const description = details[id]?.hook ?? p.tagline;
  return {
    title,
    description,
    alternates: { canonical: `/world/${id}` },
    openGraph: {
      title,
      description,
      url: `/world/${id}`,
      siteName: "EPHEMØRA",
      type: "article",
      // task-22 M2 (lead-GO): eigenes openGraph-Objekt ersetzt laut
      // mergeMetadata() das komplette Parent-Objekt inkl. images -> Bild hier.
      images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA — Software that knows when to leave." }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA — Software that knows when to leave." }],
    },
  };
}

/* Instant shell: the Suspense boundary lets Next stream the params-dependent
   world without blocking navigation (cacheComponents / PPR requirement). */
export default function WorldPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-50 bg-paper-warm" />}>
      <World params={params} />
    </Suspense>
  );
}

async function World({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!products.some((p) => p.id === id)) notFound();
  return (
    <>
      <ProductWorld id={id} />
      {/* the product's proof: a physical wax seal that opens a readable inspector
          grounded in src/lib/evidence.ts (real sha256 / DSSE receipt). */}
      <EvidenceStamp productId={id} />
    </>
  );
}
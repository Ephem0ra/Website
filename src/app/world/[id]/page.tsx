import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductPageExperience, isPublicProductId } from "@/components/ProductPageExperience";
import { products } from "@/lib/products";
import { breadcrumbJsonLd, productJsonLd, serializeJsonLd } from "@/lib/jsonld";
import { productOpenGraphImageUrl, productUrl, siteUrl } from "@/lib/site";

const MAX_DESCRIPTION_LENGTH = 200;

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

function capToLength(value: string, max: number): string {
  if (value.length <= max) return value;
  const head = value.slice(0, Math.max(0, max - 1));
  const boundary = head.lastIndexOf(" ");
  return `${(boundary > 0 ? head.slice(0, boundary) : head).trimEnd()}…`;
}

function productDescription(answer: string, status: string): string {
  const description = `${answer} ${status}.`;
  if (description.length <= MAX_DESCRIPTION_LENGTH) return description;

  // Keep the answer-first sentence and shorten the status instead of dropping
  // it entirely — the plain status fallback could exceed the 200 char budget.
  const firstSentence = answer.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() ?? answer;
  const statusHint = capToLength(status, Math.max(0, MAX_DESCRIPTION_LENGTH - firstSentence.length - 1));
  return capToLength(`${firstSentence} ${statusHint}`.trim(), MAX_DESCRIPTION_LENGTH);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = products.find((x) => x.id === id);
  if (!p || !isPublicProductId(p.id)) notFound();
  const title = `${p.seoTitle ?? p.name} · EPHEMØRA`;
  const description = productDescription(p.answer, p.status);
  const canonical = productUrl(p.id);
  const image = productOpenGraphImageUrl(p.id);
  const imageAlt = `${p.name} product page. ${p.answer} Status: ${p.status}.`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "EPHEMØRA",
      type: "article",
      // Explicit absolute images prevent Next's file-metadata resolver from
      // using localhost in development. The colocated route renders each PNG.
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
  };
}

export default async function WorldPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = products.find((product) => product.id === id);
  if (!p || !isPublicProductId(p.id)) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd(p)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbJsonLd([
              { name: "EPHEMØRA", url: siteUrl() },
              { name: "Records", url: siteUrl() },
              { name: p.name, url: productUrl(p.id) },
            ]),
          ),
        }}
      />
      <ProductPageExperience id={p.id} />
    </>
  );
}

/* Single source of truth for the canonical base URL.
   In production builds SITE_BASE also supplies the deployment pathname (the
   Next.js basePath), so public asset links never need a second hard-coded
   /Website literal. In `next dev` the app is served at the root, matching the
   NODE_ENV switch on basePath in next.config.ts. */
export const SITE_BASE = "https://ephem0ra.github.io/Website/";

/** Absolute URL against SITE_BASE; "" yields the canonical home URL. */
export function siteUrl(path = ""): string {
  return new URL(path.replace(/^\/+/, ""), SITE_BASE).toString();
}

/** Deployment pathname of the exported site; "" while running `next dev`. */
function deploymentPath(): string {
  return process.env.NODE_ENV === "production"
    ? new URL(SITE_BASE).pathname.replace(/\/+$/, "")
    : "";
}

/** Absolute public-asset URL under the basePath derived from SITE_BASE. */
export function publicAssetUrl(path: string): string {
  return new URL(`${deploymentPath()}/${path.replace(/^\/+/, "")}`, SITE_BASE).toString();
}

/** Same public asset as a basePath-safe path for links and downloads. */
export function publicAssetPath(path: string): string {
  return `${deploymentPath()}/${path.replace(/^\/+/, "")}`;
}

/** Canonical product URL, including the slash emitted by trailingSlash. */
export function productUrl(id: string): string {
  return siteUrl(`world/${encodeURIComponent(id)}/`);
}

/** Canonical URL of a product's build-time Open Graph image. */
export function productOpenGraphImageUrl(id: string): string {
  return siteUrl(`world/${encodeURIComponent(id)}/opengraph-image`);
}

/** Display form of the canonical site location. */
export function siteDisplay(): string {
  const u = new URL(SITE_BASE);
  return (u.host + u.pathname).replace(/\/+$/, "");
}

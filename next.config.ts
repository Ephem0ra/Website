import type { NextConfig } from "next";
import { SITE_BASE } from "./src/lib/site";

/* The exported site deploys to SITE_BASE (src/lib/site.ts — the single source
   of truth). When SITE_BASE carries a sub-path (e. g. a project site), that
   pathname becomes the production basePath; a user site at the domain root
   builds without one. `next dev` always runs at the root. */
const isProductionBuild = process.env.NODE_ENV === "production";
const SITE_BASE_PATHNAME = new URL(SITE_BASE).pathname.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  ...(isProductionBuild && SITE_BASE_PATHNAME ? { basePath: SITE_BASE_PATHNAME } : {}),
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  /* Dev-only route indicator badge would sit on top of the playground UI
     (it intercepted test clicks on the timeline controls); errors are still
     surfaced by the overlay. */
  devIndicators: false,
};

export default nextConfig;

import type { NextConfig } from "next";

/* The exported site deploys to https://ephem0ra.github.io/Website/, so
   production builds are served under the /Website basePath. `next dev` runs
   at the root instead; the SITE_BASE-derived asset paths in src/lib/site.ts
   switch in lockstep on NODE_ENV. */
const isProductionBuild = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  ...(isProductionBuild ? { basePath: "/Website" } : {}),
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  /* Dev-only route indicator badge would sit on top of the playground UI
     (it intercepted test clicks on the timeline controls); errors are still
     surfaced by the overlay. */
  devIndicators: false,
};

export default nextConfig;

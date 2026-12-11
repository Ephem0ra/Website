import type { Metadata } from "next";
import Link from "next/link";
import { products } from "@/lib/products";
import { productUrl, publicAssetPath, siteUrl } from "@/lib/site";
import styles from "./playground.module.css";

const TITLE = "EPHEMØRA Playground — Paper Pass.";
const DESCRIPTION =
  "An optional 3D paper world with free drive, a pass-hunt mode and a knowledge route of 13 stations on AI and quantum. The world is supplementary: every product keeps its status, evidence limits and canonical page on the regular website.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // trailingSlash: true — the canonical URL must carry the final slash.
  alternates: { canonical: siteUrl("playground/") },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "EPHEMØRA",
    type: "website",
    locale: "en_US",
    url: siteUrl("playground/"),
    images: [
      {
        url: siteUrl("og/opengraph-image"),
        width: 1200,
        height: 630,
        alt: "EPHEMØRA Playground — Paper Pass, an optional 3D paper world.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: siteUrl("og/opengraph-image"),
        width: 1200,
        height: 630,
        alt: "EPHEMØRA Playground — Paper Pass, an optional 3D paper world.",
      },
    ],
  },
};

export default function PlaygroundPage() {
  return (
    <div className={styles.frame}>
      <div className={styles.bar}>
        <Link href="/" className={styles.brand} aria-label="EPHEMØRA home">
          EPHEM<span>Ø</span>RA
        </Link>
        <span className={styles.label}>Playground</span>
        <span className={styles.grow} />
        <Link href="/" className={styles.exit}>
          <span aria-hidden="true">←</span> Website
        </Link>
      </div>

      <div className={styles.stage}>
        <iframe
          src={publicAssetPath("playground/playground.html")}
          title="Paper Pass — the optional EPHEMØRA 3D playground"
          allow="fullscreen"
        />
        <div className={styles.readable}>
          <h2>About this playground</h2>
          <p>
            Paper Pass is an optional 3D paper world: free drive and a pass-hunt mode across a mountain,
            a quarry and a forest — starting on the Ephem0ra campus. A knowledge route lines the world
            with 13 stations of simple, funny facts on AI and quantum, and a drone camera follows your
            drive. It is a supplement to the website, not a product page. The world runs in your browser
            and keeps its progress in local storage on your device.
          </p>
          <p>The canonical product records, with their exact status and evidence limits:</p>
          <ul>
            {products.map((product) => (
              <li key={product.id}>
                <Link href={productUrl(product.id)}>{product.name}</Link> — {product.status}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
"use client";

import Image from "next/image";
import { useState } from "react";
import { publicAssetPath } from "@/lib/site";
import styles from "./product-pages.module.css";
import plate from "./SkylineShowcase.module.css";

/* Two views, two tasks. The city tab explains the metaphor in callouts
   (folders → districts, files → buildings, findings → marks to review);
   Forge is labelled apart as a separate workspace, never as a function of
   the city. Both stay honest samples: static screenshots of the example
   project, no pretend interactivity. Only existing image assets are used. */
const views = [
  {
    id: "city",
    tab: "Skyline — the 3D city",
    title: "A software project, seen as a city",
    alt: "Skyline shows a sample software project as a colorful three-dimensional city.",
    src: "product/skyline/code-city.png",
    badge: "Sample project",
    callouts: [
      { term: "Folders", reads: "districts" },
      { term: "Files", reads: "buildings" },
      { term: "Findings", reads: "marks to review" },
    ],
  },
  {
    id: "forge",
    tab: "Forge — separate workspace",
    title: "Connect parts, test the result, and build",
    alt: "Forge shows a visual workspace for building and testing a small app.",
    src: "product/skyline/forge-builder.png",
    badge: "Separate workspace",
    callouts: [
      { term: "Assemble", reads: "connect parts" },
      { term: "Test", reads: "run the result" },
      { term: "Export", reads: "take the app with you" },
    ],
  },
] as const;

export default function SkylineShowcase() {
  const [active, setActive] = useState<(typeof views)[number]["id"]>("city");
  const view = views.find((item) => item.id === active) ?? views[0];

  return (
    <div className={styles.skylineShowcase}>
      <div className={styles.showcaseTopline}>
        <p>Two workspaces, two tasks</p>
        <span>Skyline city / Forge</span>
      </div>
      <div className={styles.showcaseTabs} role="group" aria-label="Choose a Skyline view">
        {views.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.showcaseTab}
            aria-pressed={active === item.id}
            onClick={() => setActive(item.id)}
          >
            <span aria-hidden="true">{active === item.id ? "●" : "○"}</span>
            {item.tab}
          </button>
        ))}
      </div>
      <figure className={`${styles.showcaseFigure} ${plate.stage}`}>
        <Image
          key={view.id}
          src={publicAssetPath(view.src)}
          alt={view.alt}
          width={1280}
          height={720}
          sizes="(max-width: 900px) 100vw, 72vw"
          unoptimized
        />
        <figcaption className={plate.caption}>
          <span>{view.title}</span>
          <span className={plate.badge}>{view.badge}</span>
        </figcaption>
      </figure>
      <ul className={plate.callouts} aria-label="How to read this view">
        {view.callouts.map((item) => (
          <li key={item.term}>
            <span className={plate.calloutTerm}>{item.term}</span>
            <span className={plate.calloutArrow} aria-hidden="true">→</span>
            <span className={plate.calloutRead}>{item.reads}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

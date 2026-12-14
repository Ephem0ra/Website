"use client";

import Image from "next/image";
import { useState } from "react";
import { publicAssetPath } from "@/lib/site";
import styles from "./product-pages.module.css";

const views = [
  {
    id: "city",
    label: "Explore a codebase",
    title: "A software project, seen as a city",
    alt: "Skyline shows a sample software project as a colorful three-dimensional city.",
    src: "product/skyline/code-city.png",
  },
  {
    id: "forge",
    label: "Build with Forge",
    title: "Connect parts, test the result, and build",
    alt: "Forge shows a visual workspace for building and testing a small app.",
    src: "product/skyline/forge-builder.png",
  },
] as const;

export default function SkylineShowcase() {
  const [active, setActive] = useState<(typeof views)[number]["id"]>("city");
  const view = views.find((item) => item.id === active) ?? views[0];

  return (
    <div className={styles.skylineShowcase}>
      <div className={styles.showcaseTopline}>
        <p>Two ways to explore</p>
        <span>Skyline / Forge</span>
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
            {item.label}
          </button>
        ))}
      </div>
      <figure className={styles.showcaseFigure}>
        <Image
          key={view.id}
          src={publicAssetPath(view.src)}
          alt={view.alt}
          width={1280}
          height={720}
          sizes="(max-width: 900px) 100vw, 58vw"
          unoptimized
        />
        <figcaption>
          <span>{view.title}</span>
          <span>Sample view</span>
        </figcaption>
      </figure>
    </div>
  );
}

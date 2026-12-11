"use client";

import Link from "next/link";
import { useRef } from "react";
import styles from "@/app/home.module.css";

export function MobileNavigation() {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const close = () => detailsRef.current?.removeAttribute("open");

  return (
    <details
      ref={detailsRef}
      className={styles.mobileMenu}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <summary
        aria-label="Open navigation"
        onClick={(event) => {
          if (detailsRef.current?.open) {
            event.preventDefault();
            close();
          }
        }}
      >
        <span />
        <span />
      </summary>
      <nav aria-label="Mobile navigation" onClick={close}>
        <a href="#products">Products</a>
        <a href="#approach">Approach</a>
        <a href="#company">Company</a>
        <a href="#contact">Contact</a>
        <Link href="/playground">Playground</Link>
      </nav>
    </details>
  );
}

"use client";

/* Portal-Link (Teil II, P1/P3-11): eine echte <a href>-Navigation, die beim
   einfachen Linksklick durch das Portal läuft (Kupfer-Ring vom Klickpunkt,
   Eck-Fold, Titelkarte — WorldTransition, Modus "portal"). Ohne JS, mit
   Mittelklick/Meta/Shift/Alt oder target=_blank bleibt es ein normaler Link
   (P4: SEO/Fallback unangetastet). Tastatur-Aktivierung (detail 0) nimmt die
   Elementmitte als Ring-Ursprung (P5). */

import Link from "next/link";
import { useContext } from "react";
import type { ComponentProps, MouseEvent, MouseEventHandler } from "react";
import { WorldTransitionContext } from "@/components/WorldTransition";

type PortalLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  href: string;
  world: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export default function PortalLink({ href, world, onClick, ...props }: PortalLinkProps) {
  const transition = useContext(WorldTransitionContext);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      !transition ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      props.target === "_blank"
    ) return;

    event.preventDefault();
    /* Ein Layout-Lese zum Klickzeitpunkt (Benutzergeste, kein Scroll-Handler):
       der Ring-Ursprung. Tastatur-Enter liefert detail 0 und (0,0)-Koordinaten
       → Elementmitte. */
    let origin: { x: number; y: number };
    if (event.detail === 0 || (event.clientX === 0 && event.clientY === 0)) {
      const rect = event.currentTarget.getBoundingClientRect();
      origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    } else {
      origin = { x: event.clientX, y: event.clientY };
    }
    transition.goToWorld(href, world, { portal: true, origin });
  };

  /* data-portal-link: der universelle Route-Sheet in template.tsx lässt diese
     Links in Ruhe — das Portal ist hier die einzige Übergangsquelle. */
  return <Link {...props} href={href} onClick={handleClick} data-portal-link="" />;
}

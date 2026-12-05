"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const RADIUS = 80; // px alrededor del cursor en los que las letras reaccionan
const PUSH = 16; // desplazamiento máximo de una letra, en px

/**
 * Lista de badges cuyas letras se alejan del cursor cuando este se acerca.
 * Solo se activa con mouse (puntero fino) y si el usuario no pidió menos movimiento.
 */
export default function RepelTags({
  tags,
  className = "",
  itemClassName = "",
}: {
  tags: readonly string[];
  className?: string;
  itemClassName?: string;
}) {
  const root = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    const chars = Array.from(el.querySelectorAll<HTMLElement>("[data-char]")).map((node) => ({
      node,
      xTo: gsap.quickTo(node, "x", { duration: 0.45, ease: "power3" }),
      yTo: gsap.quickTo(node, "y", { duration: 0.45, ease: "power3" }),
      moved: false,
    }));

    let frame = 0;
    let px = 0;
    let py = 0;
    let active = false;

    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const near =
        px > box.left - RADIUS &&
        px < box.right + RADIUS &&
        py > box.top - RADIUS &&
        py < box.bottom + RADIUS;

      if (!near && !active) return;
      active = near;

      for (const c of chars) {
        // offsetLeft/Top no incluyen el transform, así la posición base no "tiembla"
        const dx = box.left + c.node.offsetLeft + c.node.offsetWidth / 2 - px;
        const dy = box.top + c.node.offsetTop + c.node.offsetHeight / 2 - py;
        const dist = Math.hypot(dx, dy);

        if (near && dist < RADIUS) {
          const force = (1 - dist / RADIUS) ** 2 * PUSH;
          const safe = dist || 1;
          c.xTo((dx / safe) * force);
          c.yTo((dy / safe) * force);
          c.moved = true;
        } else if (c.moved) {
          c.xTo(0);
          c.yTo(0);
          c.moved = false;
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
      gsap.killTweensOf(chars.map((c) => c.node));
    };
  }, []);

  return (
    <ul ref={root} className={`relative ${className}`}>
      {tags.map((tag) => (
        <li key={tag} className={itemClassName} aria-label={tag}>
          {tag.split(" ").map((word, w) => (
            <span key={w} aria-hidden>
              {w > 0 && " "}
              <span className="inline-block whitespace-nowrap">
                {Array.from(word).map((ch, i) => (
                  <span key={i} data-char className="inline-block will-change-transform">
                    {ch}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </li>
      ))}
    </ul>
  );
}

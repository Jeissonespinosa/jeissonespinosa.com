"use client";

import { useEffect } from "react";
import { gsap } from "@/lib/gsap";
import { onLoaded } from "@/lib/loaded";

const RADIUS = 80; // px desde el borde de una letra en los que reacciona al cursor
// Sin efecto: enlaces y botones (deben ser fáciles de clicar) y títulos
const SKIP =
  "a,button,h1,h2,h3,[data-no-repel],[data-repel],script,style,noscript,svg,textarea,input,select";
const MAX_FONT_SIZE = 48; // px; el texto más grande que esto (marquesina, cifras) tampoco se mueve

type Char = {
  node: HTMLElement;
  xTo?: (value: number) => unknown;
  yTo?: (value: number) => unknown;
  moved: boolean;
};
type Group = { el: HTMLElement; chars: Char[]; push: number; active: boolean };

/**
 * Hace que las letras del texto del sitio se alejen del cursor (párrafos,
 * etiquetas y textos pequeños; no enlaces, botones ni títulos).
 *
 * Tras el preloader parte cada nodo de texto en palabras y letras (spans) y,
 * al mover el mouse, empuja las letras cercanas. Solo se activa con mouse
 * (puntero fino) y si el usuario no pidió menos movimiento; en el resto de
 * casos el HTML queda intacto. Para excluir una zona: `data-no-repel`.
 */
export default function TextRepel() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    let stop = () => {};
    const off = onLoaded(() => {
      stop = start();
    });
    return () => {
      off();
      stop();
    };
  }, []);

  return null;
}

/** Envuelve cada nodo de texto en <span data-repel> con palabras (.rw) y letras (.rc). */
function splitText(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue?.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent || parent.closest(SKIP)) return NodeFilter.FILTER_REJECT;
      if (parseFloat(getComputedStyle(parent).fontSize) >= MAX_FONT_SIZE) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    // Un solo envoltorio por nodo: así sigue siendo un único hijo en contenedores flex
    const wrapper = document.createElement("span");
    wrapper.dataset.repel = "";
    for (const token of (node.nodeValue ?? "").split(/(\s+)/)) {
      if (!token) continue;
      if (/^\s+$/.test(token)) {
        wrapper.append(token);
        continue;
      }
      const word = document.createElement("span");
      word.className = "rw";
      for (const ch of Array.from(token)) {
        const c = document.createElement("span");
        c.className = "rc";
        c.textContent = ch;
        word.append(c);
      }
      wrapper.append(word);
    }
    node.replaceWith(wrapper);
  }
}

function start() {
  splitText(document.body);

  const groups = new Map<Element, Group>();
  const visible = new Set<Group>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const group = groups.get(entry.target);
        if (!group) continue;
        if (entry.isIntersecting) visible.add(group);
        else {
          visible.delete(group);
          release(group);
        }
      }
    },
    { rootMargin: `${RADIUS}px` }
  );

  document.querySelectorAll<HTMLElement>("[data-repel]").forEach((el) => {
    const size = parseFloat(getComputedStyle(el).fontSize) || 16;
    groups.set(el, {
      el,
      chars: Array.from(el.querySelectorAll<HTMLElement>(".rc"), (node) => ({ node, moved: false })),
      push: Math.min(22, Math.max(16, size * 0.35)),
      active: false,
    });
    io.observe(el);
  });

  const release = (group: Group) => {
    if (!group.active) return;
    group.active = false;
    for (const c of group.chars) {
      if (!c.moved) continue;
      c.xTo?.(0);
      c.yTo?.(0);
      c.moved = false;
    }
  };

  let frame = 0;
  let px = -9999;
  let py = -9999;

  const update = () => {
    frame = 0;
    for (const group of visible) {
      if (!group.el.isConnected) continue; // React reemplazó ese texto
      const box = group.el.getBoundingClientRect();
      const near =
        px > box.left - RADIUS &&
        px < box.right + RADIUS &&
        py > box.top - RADIUS &&
        py < box.bottom + RADIUS;
      if (!near) {
        release(group);
        continue;
      }
      group.active = true;

      for (const c of group.chars) {
        const r = c.node.getBoundingClientRect();
        // Posición de reposo: se descuenta el desplazamiento que la letra ya tiene
        const ox = c.xTo ? Number(gsap.getProperty(c.node, "x")) : 0;
        const oy = c.xTo ? Number(gsap.getProperty(c.node, "y")) : 0;
        const left = r.left - ox;
        const top = r.top - oy;
        const dist = Math.hypot(
          Math.max(left - px, 0, px - (left + r.width)),
          Math.max(top - py, 0, py - (top + r.height))
        );

        if (dist < RADIUS) {
          const dx = left + r.width / 2 - px;
          const dy = top + r.height / 2 - py;
          const len = Math.hypot(dx, dy) || 1;
          const force = (1 - dist / RADIUS) ** 2 * group.push;
          c.xTo ??= gsap.quickTo(c.node, "x", { duration: 0.45, ease: "power3" });
          c.yTo ??= gsap.quickTo(c.node, "y", { duration: 0.45, ease: "power3" });
          c.xTo((dx / len) * force);
          c.yTo((dy / len) * force);
          c.moved = true;
        } else if (c.moved) {
          c.xTo?.(0);
          c.yTo?.(0);
          c.moved = false;
        }
      }
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const onMove = (e: PointerEvent) => {
    px = e.clientX;
    py = e.clientY;
    schedule();
  };
  const onLeave = () => {
    px = -9999;
    py = -9999;
    schedule();
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", schedule, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);

  return () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("scroll", schedule);
    document.documentElement.removeEventListener("mouseleave", onLeave);
    if (frame) cancelAnimationFrame(frame);
    io.disconnect();
    groups.forEach(release);
  };
}

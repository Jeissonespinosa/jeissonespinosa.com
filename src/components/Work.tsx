"use client";

import { useRef } from "react";
import Image from "next/image";
import type { Site } from "@/content/site";
import { gsap, useGSAP } from "@/lib/gsap";
import SectionHeader from "./ui/SectionHeader";

export default function Work({ site }: { site: Site }) {
  const root = useRef<HTMLElement>(null);

  // Parallax interno de cada imagen
  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>(".work-media").forEach((media) => {
        gsap.fromTo(
          media,
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: "none",
            scrollTrigger: {
              trigger: media.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="proyectos" className="px-6 py-28 md:px-10 md:py-40">
      <SectionHeader {...site.sections.work} />

      <ul className="mt-20 grid gap-x-8 gap-y-16 md:grid-cols-2 md:gap-y-24">
        {site.projects.map((p, i) => (
          <li key={p.title} className={i % 2 === 1 ? "md:mt-32" : ""} data-reveal>
            <a
              href={p.href}
              className="group block"
              data-cursor={site.ui.view}
              target="_blank"
              rel="noreferrer"
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-bg-2">
                <div className="work-media absolute -inset-y-[10%] inset-x-0 transition-transform duration-1000 ease-out-expo group-hover:scale-[1.04]">
                  <Image
                    src={p.image}
                    alt={p.title}
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover object-top"
                    priority={i < 2}
                  />
                </div>
                {p.detail && (
                  <div className="absolute bottom-4 right-4 w-[46%] overflow-hidden rounded-lg border border-black/10 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.55)] transition-transform duration-700 ease-out-expo group-hover:scale-95 md:bottom-5 md:right-5">
                    <Image
                      src={p.detail.image}
                      alt={p.detail.alt}
                      width={1680}
                      height={947}
                      sizes="(min-width: 768px) 23vw, 46vw"
                      className="block h-auto w-full"
                    />
                  </div>
                )}
                {/* Al pasar el mouse: lo que se construyó para el cliente */}
                <div className="absolute inset-0 flex flex-col justify-end bg-bg/85 p-5 opacity-0 backdrop-blur-sm transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 md:p-7">
                  <span className="text-xs uppercase tracking-[0.18em] text-accent">
                    {site.ui.built}
                  </span>
                  <ul className="mt-3 grid translate-y-3 gap-x-6 gap-y-1.5 text-sm text-fg transition-transform duration-700 ease-out-expo group-hover:translate-y-0 sm:grid-cols-2">
                    {p.highlights.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span aria-hidden className="text-accent">
                          +
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <span className="absolute left-5 top-5 rounded-full border border-fg/20 bg-bg/60 px-3 py-1 text-xs tracking-[0.08em] text-fg backdrop-blur-sm">
                  {p.domain}
                </span>
              </div>

              <div className="mt-6 flex items-start justify-between gap-6">
                <div>
                  <h3 className="display text-[clamp(1.6rem,2.6vw,2.4rem)] transition-colors duration-500 group-hover:text-accent">
                    {p.title}
                  </h3>
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-muted">
                    {p.category}
                  </p>
                </div>
                <span
                  aria-hidden
                  className="mt-2 shrink-0 text-xl transition-transform duration-500 ease-out-expo group-hover:-translate-y-1 group-hover:translate-x-1"
                >
                  ↗
                </span>
              </div>
              {p.description && (
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">{p.description}</p>
              )}
              <p className="mt-4 text-xs tracking-[0.04em] text-fg/60">{p.stack.join(" · ")}</p>
              {/* En pantallas táctiles no hay hover: se muestran como etiquetas */}
              <ul className="mt-4 hidden flex-wrap gap-2 [@media(hover:none)]:flex">
                {p.highlights.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-line px-3 py-1 text-xs text-muted"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

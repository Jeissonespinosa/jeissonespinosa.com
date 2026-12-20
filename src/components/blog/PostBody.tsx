import type { ReactNode } from "react";
import type { Block } from "@/lib/blog";

/** Convierte **negrita**, `código` y [enlaces](url) en elementos. */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return parts.filter(Boolean).map((part, index) => {
    if (part.startsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`")) {
      return (
        <code key={index} className="rounded bg-fg/10 px-1.5 py-0.5 text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:\/\//.test(link[2]);
      return (
        <a
          key={index}
          href={link[2]}
          className="text-fg underline decoration-accent decoration-1 underline-offset-4 transition-colors hover:text-accent"
          {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

export default function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="text-[1.0625rem] leading-[1.75] text-fg/80">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={index}
                id={block.id}
                className="mt-14 mb-5 scroll-mt-24 font-display text-3xl leading-tight font-semibold tracking-tight text-fg md:text-4xl"
              >
                {inline(block.text)}
              </h2>
            );
          case "h3":
            return (
              <h3
                key={index}
                id={block.id}
                className="mt-9 mb-3 scroll-mt-24 font-display text-xl font-semibold tracking-tight text-fg md:text-2xl"
              >
                {inline(block.text)}
              </h3>
            );
          case "p":
            return (
              <p key={index} className="mb-5">
                {inline(block.text)}
              </p>
            );
          case "quote":
            return (
              <blockquote key={index} className="mb-6 border-l-2 border-accent pl-5 text-lg text-fg">
                {inline(block.text)}
              </blockquote>
            );
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List
                key={index}
                className={`mb-6 space-y-2 pl-6 marker:text-accent ${block.type === "ul" ? "list-disc" : "list-decimal"}`}
              >
                {block.items.map((item, i) => (
                  <li key={i} className="pl-1">
                    {inline(item)}
                  </li>
                ))}
              </List>
            );
          }
          case "table":
            return (
              <div key={index} className="mb-8 overflow-x-auto rounded-2xl border border-line">
                <table className="w-full min-w-[34rem] border-collapse text-left text-[0.9375rem]">
                  <thead>
                    <tr>
                      {block.head.map((cell, i) => (
                        <th
                          key={i}
                          scope="col"
                          className="border-b border-line bg-bg-2 px-4 py-3 text-xs font-medium tracking-[0.14em] text-muted uppercase"
                        >
                          {inline(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-b border-line last:border-b-0">
                        {row.map((cell, c) => (
                          <td key={c} className={`px-4 py-3 align-top ${c === 0 ? "font-medium text-fg" : ""}`}>
                            {inline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { markLoaded } from "@/lib/loaded";

/**
 * Para páginas sin preloader (blog): avisa de inmediato que la página está lista,
 * así el scroll suave y los `data-reveal` arrancan sin esperar.
 */
export default function MarkLoaded() {
  useEffect(() => {
    markLoaded();
  }, []);
  return null;
}

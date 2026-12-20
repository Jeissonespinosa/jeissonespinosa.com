"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/**
 * Botón de envío que se bloquea y cambia de texto mientras corre la acción del formulario.
 * Para acciones lentas (leer LinkedIn, escribir una hoja de vida): evita el doble clic.
 */
export default function SubmitButton({
  children,
  pending,
  className = "crm-btn",
  disabled = false,
  ...props
}: {
  children: ReactNode;
  pending: string;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  title?: string;
}) {
  const status = useFormStatus();
  return (
    <button type="submit" className={className} disabled={disabled || status.pending} aria-busy={status.pending} {...props}>
      {status.pending ? pending : children}
    </button>
  );
}

"use client";

export default function PrintButton() {
  return (
    <button type="button" className="crm-btn crm-btn-quiet" onClick={() => window.print()}>
      Imprimir / PDF
    </button>
  );
}

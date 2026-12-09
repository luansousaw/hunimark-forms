"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full bg-hm-navy px-5 py-2 text-sm font-semibold text-white">
      Imprimir / Salvar em PDF
    </button>
  );
}

import { isDemo } from "@/lib/demo";

/** Aviso fixo quando o site roda com os dados de exemplo (sem banco). */
export function DemoBanner() {
  if (!isDemo()) return null;
  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-xs text-amber-900 print:hidden">
      Modo demonstração: dados de exemplo, nada é salvo de verdade. Para usar de verdade, conecte o banco (<code>docs/banco-de-dados.md</code>).
    </div>
  );
}

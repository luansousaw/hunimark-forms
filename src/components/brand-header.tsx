/** Cabeçalho com a marca, no estilo do app Hunimark. */
export function BrandHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 bg-hm-bg shadow-hm-header">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
        <span className="flex items-center gap-2 font-semibold tracking-wide text-hm-ink">
          <span aria-hidden className="grid size-7 place-items-center rounded-lg border-2 border-hm-blue/70 text-xs font-bold text-hm-navy">
            H
          </span>
          HUNIMARK
        </span>
        {children}
      </div>
    </header>
  );
}

import Image from "next/image";
import Link from "next/link";

/** Cabeçalho com a logo oficial. Sem filhos: logo centralizada (formulário público). Com filhos: logo à esquerda e menu à direita (painel). */
export function BrandHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 bg-hm-bg shadow-hm-header">
      <div className={`mx-auto flex h-20 w-full max-w-5xl items-center px-4 ${children ? "justify-between" : "justify-center"}`}>
        <Link href={children ? "/admin" : "#"} aria-label="Hunimark" className="flex items-center">
          <Image src="/hunimark-logo.png" alt="Hunimark" width={200} height={80} priority className="h-14 w-auto sm:h-16" />
        </Link>
        {children}
      </div>
    </header>
  );
}

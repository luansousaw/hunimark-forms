import Link from "next/link";
import { requireAdmin } from "@/lib/admin-session";
import { BrandHeader } from "@/components/brand-header";
import { logout } from "../actions";

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <BrandHeader>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/admin" className="rounded-full px-3 py-2 font-medium text-hm-navy hover:bg-hm-navy/10">Eventos</Link>
          <Link href="/admin/membros" className="rounded-full px-3 py-2 font-medium text-hm-navy hover:bg-hm-navy/10">Membros</Link>
          <form action={logout}>
            <button className="rounded-full px-3 py-2 text-hm-muted hover:bg-hm-raised">Sair</button>
          </form>
        </nav>
      </BrandHeader>
      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6">{children}</main>
    </>
  );
}

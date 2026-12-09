import { listMembers } from "@/lib/admin-data";
import { Avatar, fmtDate, GroupPills } from "@/components/admin-ui";
import { addMember, renameMember } from "../../actions";

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const all = await listMembers();
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const members = q ? all.filter((m) => norm(m.name).includes(norm(q)) || m.groups.some((g) => norm(g).includes(norm(q)))) : all;
  const active = all.filter((m) => m.status === "active");
  const lastSync = members.map((m) => m.last_synced_at).filter(Boolean).sort().pop();

  return (
    <>
      <h1 className="text-2xl font-semibold">Membros</h1>
      <p className="mt-1 text-sm text-hm-muted">
        {active.length} ativos · {all.length - active.length} inativos
        {lastSync && <> · última sincronização {fmtDate(lastSync)}</>} · atualize pelo Claude com <code>/sincronizar-membros</code>
      </p>

      <details className="mt-5 rounded-2xl border border-hm-line bg-hm-card p-4">
        <summary className="cursor-pointer text-sm font-medium text-hm-navy">+ Adicionar membro</summary>
        <form action={addMember} className="mt-3 grid gap-2 sm:grid-cols-[2fr_1.2fr_1fr_auto]">
          <input name="name" required placeholder="Nome e sobrenome" aria-label="Nome e sobrenome" className="rounded-xl border border-hm-line bg-white px-3 py-2 text-sm" />
          <input name="phone" placeholder="Celular (opcional)" aria-label="Celular (opcional)" className="rounded-xl border border-hm-line bg-white px-3 py-2 text-sm" />
          <input name="group" placeholder="Grupo (opcional)" aria-label="Grupo (opcional)" className="rounded-xl border border-hm-line bg-white px-3 py-2 text-sm" />
          <button className="rounded-full bg-hm-navy px-5 py-2 text-sm font-semibold text-white">Adicionar</button>
        </form>
      </details>

      <form className="mt-5">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou grupo" aria-label="Buscar membro" className="w-full rounded-full border border-hm-line bg-white px-5 py-2.5 text-sm focus:border-hm-navy focus:outline-none sm:max-w-sm" />
      </form>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-hm-line bg-hm-card">
        <table className="w-full text-sm">
          <thead className="text-left text-hm-muted">
            <tr className="border-b border-hm-line">
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Celular</th>
              <th className="px-4 py-3 font-medium">Grupos</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className={`border-b border-hm-line/50 last:border-0 ${m.status !== "active" ? "opacity-50" : ""}`}>
                <td className="px-4 py-2">
                  <form action={renameMember} className="flex items-center gap-2">
                    <Avatar name={m.name} />
                    <input type="hidden" name="id" value={m.id} />
                    <input
                      name="name"
                      defaultValue={m.name}
                      aria-label={`Nome de ${m.name}`}
                      className="w-full min-w-40 rounded-lg border border-transparent bg-transparent px-2 py-1 hover:border-hm-line focus:border-hm-navy focus:bg-white focus:outline-none"
                    />
                    <button className="sr-only focus:not-sr-only focus:rounded-full focus:bg-hm-navy focus:px-3 focus:py-1 focus:text-xs focus:text-white">Salvar</button>
                  </form>
                  {m.status !== "active" && <span className="px-2 text-xs text-hm-muted">inativo</span>}
                </td>
                <td className="px-4 py-2 tabular-nums text-hm-muted">{m.phone ?? "—"}</td>
                <td className="px-4 py-2"><GroupPills groups={m.groups} /></td>
              </tr>
            ))}
            {members.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-hm-muted">Nenhum membro encontrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

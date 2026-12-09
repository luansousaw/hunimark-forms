import { listMembers } from "@/lib/admin-data";
import { fmtDate } from "@/components/admin-ui";
import { renameMember } from "../../actions";

export default async function MembersPage() {
  const members = await listMembers();
  const active = members.filter((m) => m.status === "active");
  const lastSync = members.map((m) => m.last_synced_at).filter(Boolean).sort().pop();

  return (
    <>
      <h1 className="text-2xl font-semibold">Membros</h1>
      <p className="mt-1 text-sm text-hm-muted">
        {active.length} ativos · {members.length - active.length} inativos
        {lastSync && <> · última sincronização {fmtDate(lastSync)}</>} · atualize pelo Claude com <code>/sincronizar-membros</code>
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-hm-line bg-hm-card">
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
                <td className="px-4 py-2 tabular-nums text-hm-muted">{m.phone}</td>
                <td className="px-4 py-2">{m.groups.join(" · ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

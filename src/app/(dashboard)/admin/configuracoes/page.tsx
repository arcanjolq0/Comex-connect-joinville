import { requireRole } from "@/lib/session";

export default async function AdminSettingsPage() {
  await requireRole(["ADMIN"]);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Configuracoes</h1>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Politicas do MVP</h2>
        <ul className="mt-3 grid gap-2 text-sm text-slate-600">
          <li>Empresas precisam de aprovacao antes de publicar vagas.</li>
          <li>Vagas novas ficam pendentes ate revisao administrativa.</li>
          <li>Acoes administrativas relevantes sao registradas em auditoria.</li>
        </ul>
      </section>
    </div>
  );
}

import { deactivateOwnAccount } from "@/lib/actions";
import { companyStatusLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function CompanySettingsPage() {
  const session = await requireRole(["COMPANY"]);
  const company = await prisma.companyProfile.findUnique({
    where: { userId: session.user.id },
  });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Configuracoes</h1>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Status da empresa</h2>
        <p className="mt-2 text-sm text-slate-600">
          {company ? companyStatusLabels[company.approvalStatus] : "Perfil nao criado"}
        </p>
      </section>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Desativar conta</h2>
        <p className="mt-2 text-sm text-slate-600">
          A desativacao bloqueia o login e preserva historico operacional.
        </p>
        <form action={deactivateOwnAccount} className="mt-4">
          <button type="submit" className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700">Desativar conta</button>
        </form>
      </section>
    </div>
  );
}

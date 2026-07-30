import { updateCompanyProfile } from "@/lib/actions";
import { companyStatusLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function CompanyProfilePage() {
  const session = await requireRole(["COMPANY"]);
  const company = await prisma.companyProfile.findUnique({
    where: { userId: session.user.id },
  });

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">Perfil da empresa</h1>
        <p className="mt-2 text-slate-600">
          Status atual: {company ? companyStatusLabels[company.approvalStatus] : "sem perfil"}
        </p>
        {company?.approvalStatus === "APPROVED" ? (
          <p className="mt-2 text-sm text-amber-800">
            Alterações nos dados aprovados enviarão o perfil novamente para análise.
          </p>
        ) : null}
      </div>
      <form action={updateCompanyProfile} className="grid gap-5 rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <div className="grid gap-4 md:grid-cols-2">
          <input name="legalName" required placeholder="Razao social" defaultValue={company?.legalName ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="tradeName" required placeholder="Nome fantasia" defaultValue={company?.tradeName ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <input name="cnpj" required placeholder="CNPJ" defaultValue={company?.cnpj ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="city" placeholder="Cidade" defaultValue={company?.city ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="state" placeholder="UF" defaultValue={company?.state ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        </div>
        <input name="address" placeholder="Endereco" defaultValue={company?.address ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        <input name="site" placeholder="Site" defaultValue={company?.site ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="description" placeholder="Descricao da empresa" defaultValue={company?.description ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        <button type="submit" className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Salvar perfil</button>
      </form>
    </div>
  );
}

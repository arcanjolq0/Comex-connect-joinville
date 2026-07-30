import { CursorPagination } from "@/components/cursor-pagination";
import { approveCompany, rejectCompany } from "@/lib/actions";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminCompanyApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  await requireRole(["ADMIN"]);
  const cursor = normalizeCursor((await searchParams).cursor);
  const rows = await prisma.companyProfile.findMany({
    where: { approvalStatus: "PENDING" },
    select: {
      id: true,
      tradeName: true,
      legalName: true,
      cnpj: true,
      description: true,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: companies, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Aprovacao de empresas
      </h1>
      <div className="grid gap-3">
        {companies.map((company) => (
          <article
            key={company.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <h2 className="font-semibold text-slate-950">
              {company.tradeName}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {company.legalName} · {company.cnpj}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {company.description ?? "Sem descricao."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <form action={approveCompany}>
                <input type="hidden" name="companyId" value={company.id} />
                <button
                  type="submit"
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Aprovar
                </button>
              </form>
              <form action={rejectCompany}>
                <input type="hidden" name="companyId" value={company.id} />
                <button
                  type="submit"
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Rejeitar
                </button>
              </form>
            </div>
          </article>
        ))}
        {companies.length === 0 ? (
          <p className="text-slate-600">Nenhuma empresa pendente.</p>
        ) : null}
      </div>
      <CursorPagination
        pathname="/admin/empresas/aprovacao"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

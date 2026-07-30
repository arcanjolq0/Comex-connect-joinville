import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { companyStatusLabels } from "@/lib/labels";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminCompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  await requireRole(["ADMIN"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.companyProfile.findMany({
    select: {
      id: true,
      tradeName: true,
      legalName: true,
      cnpj: true,
      approvalStatus: true,
      _count: { select: { jobs: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: companies, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Empresas</h1>
      <div className="grid gap-3">
        {companies.map((company) => (
          <article
            key={company.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950">
                  {company.tradeName}
                </h2>
                <p className="text-sm text-slate-500">
                  {company.legalName} · {company.cnpj}
                </p>
              </div>
              <StatusBadge
                tone={company.approvalStatus === "APPROVED" ? "green" : "amber"}
              >
                {companyStatusLabels[company.approvalStatus]}
              </StatusBadge>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {company._count.jobs} vaga(s) cadastrada(s)
            </p>
          </article>
        ))}
      </div>
      <CursorPagination
        pathname="/admin/empresas"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

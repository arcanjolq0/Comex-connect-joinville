import { CursorPagination } from "@/components/cursor-pagination";
import { approveJob, blockJob } from "@/lib/actions";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminJobApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  await requireRole(["ADMIN"]);
  const cursor = normalizeCursor((await searchParams).cursor);
  const rows = await prisma.job.findMany({
    where: { status: "PENDING_APPROVAL" },
    select: {
      id: true,
      title: true,
      description: true,
      company: { select: { tradeName: true } },
      area: { select: { name: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: jobs, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Aprovacao de vagas
      </h1>
      <div className="grid gap-3">
        {jobs.map((job) => (
          <article
            key={job.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <h2 className="font-semibold text-slate-950">{job.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {job.company.tradeName} · {job.area?.name ?? "Sem categoria"}
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {job.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <form action={approveJob}>
                <input type="hidden" name="jobId" value={job.id} />
                <button
                  type="submit"
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Aprovar
                </button>
              </form>
              <form action={blockJob}>
                <input type="hidden" name="jobId" value={job.id} />
                <button
                  type="submit"
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Bloquear
                </button>
              </form>
            </div>
          </article>
        ))}
        {jobs.length === 0 ? (
          <p className="text-slate-600">Nenhuma vaga pendente.</p>
        ) : null}
      </div>
      <CursorPagination
        pathname="/admin/vagas/aprovacao"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

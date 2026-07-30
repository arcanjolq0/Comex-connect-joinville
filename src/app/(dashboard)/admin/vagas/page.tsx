import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { jobStatusLabels } from "@/lib/labels";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  await requireRole(["ADMIN"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.job.findMany({
    select: {
      id: true,
      title: true,
      status: true,
      company: { select: { tradeName: true } },
      area: { select: { name: true } },
      _count: { select: { applications: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: jobs, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Vagas</h1>
      <div className="grid gap-3">
        {jobs.map((job) => (
          <article
            key={job.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950">{job.title}</h2>
                <p className="text-sm text-slate-500">
                  {job.company.tradeName} · {job.area?.name ?? "Sem categoria"}
                </p>
              </div>
              <StatusBadge
                tone={job.status === "PUBLISHED" ? "green" : "amber"}
              >
                {jobStatusLabels[job.status]}
              </StatusBadge>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {job._count.applications} candidatura(s)
            </p>
          </article>
        ))}
      </div>
      <CursorPagination
        pathname="/admin/vagas"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

import Link from "next/link";
import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { closeJob } from "@/lib/actions";
import { jobStatusLabels, workModeLabels } from "@/lib/labels";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function CompanyJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  const session = await requireRole(["COMPANY"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.job.findMany({
    where: { company: { userId: session.user.id } },
    select: {
      id: true,
      title: true,
      status: true,
      workMode: true,
      area: { select: { name: true } },
      _count: { select: { applications: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: jobs, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-slate-950">
            Minhas vagas
          </h1>
          <p className="mt-2 text-slate-600">
            Crie, edite e encerre vagas da sua empresa.
          </p>
        </div>
        <Link
          href="/empresa/vagas/nova"
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Criar vaga
        </Link>
      </div>
      <div className="grid gap-4">
        {jobs.map((job) => (
          <article
            key={job.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">
                  {job.title}
                </h2>
                <p className="text-sm text-slate-500">
                  {job.area?.name ?? "Sem categoria"} ·{" "}
                  {workModeLabels[job.workMode]}
                </p>
              </div>
              <StatusBadge
                tone={job.status === "PUBLISHED" ? "green" : "amber"}
              >
                {jobStatusLabels[job.status]}
              </StatusBadge>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {job._count.applications} candidatura(s)
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/empresa/vagas/${job.id}/editar`}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                Editar
              </Link>
              {job.status !== "CLOSED" ? (
                <form action={closeJob}>
                  <input type="hidden" name="jobId" value={job.id} />
                  <button
                    type="submit"
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
                  >
                    Encerrar
                  </button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      <CursorPagination
        pathname="/empresa/vagas"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

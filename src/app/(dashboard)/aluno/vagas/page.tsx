import Link from "next/link";
import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { getPublicJobs } from "@/lib/data";
import { workModeLabels } from "@/lib/labels";
import { normalizeCursor } from "@/lib/pagination";
import { requireRole } from "@/lib/session";

export default async function StudentJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  await requireRole(["STUDENT"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const { items: jobs, nextCursor } = await getPublicJobs(cursor);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">Buscar vagas</h1>
        <p className="mt-2 text-slate-600">
          Vagas aprovadas disponiveis para candidatura.
        </p>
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
                  {job.company.tradeName} ·{" "}
                  {job.area?.name ?? "Area nao informada"}
                </p>
              </div>
              <StatusBadge tone="blue">
                {workModeLabels[job.workMode]}
              </StatusBadge>
            </div>
            <p className="mt-3 line-clamp-3 text-sm text-slate-600">
              {job.description}
            </p>
            <Link
              href={`/vagas/${job.id}`}
              className="mt-4 inline-flex rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Ver e candidatar-se
            </Link>
          </article>
        ))}
      </div>
      <CursorPagination
        pathname="/aluno/vagas"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

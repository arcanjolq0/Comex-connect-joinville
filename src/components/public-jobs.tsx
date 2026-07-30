import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { getPublicJobs } from "@/lib/data";
import { workModeLabels } from "@/lib/labels";

export function PublicJobsHeader() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">
          Vagas publicas
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Vagas aprovadas pelo administrador e publicadas por empresas
          validadas.
        </p>
      </div>
      <Link
        href="/entrar"
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-blue-300 hover:text-blue-800"
      >
        Entrar para candidatar-se
      </Link>
    </div>
  );
}

export async function PublicJobsList({ cursor }: { cursor?: string }) {
  const { items: jobs, nextCursor } = await getPublicJobs(cursor);

  return (
    <div className="mt-8 grid gap-4">
      {jobs.map((job) => (
        <article
          key={job.id}
          className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-blue-700">
                {job.area?.name ?? "Area nao informada"}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">
                {job.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {job.company.tradeName} · {job.location ?? "Local a combinar"}
              </p>
            </div>
            <StatusBadge tone="blue">
              {workModeLabels[job.workMode]}
            </StatusBadge>
          </div>
          <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">
            {job.description}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-slate-500">
              {job._count.applications} candidatura(s)
            </span>
            <Link
              href={`/vagas/${job.id}`}
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Ver detalhes
            </Link>
          </div>
        </article>
      ))}
      {jobs.length === 0 ? (
        <div className="rounded-lg bg-white p-6 text-slate-600 ring-1 ring-slate-200">
          Nenhuma vaga publicada nesta pagina.
        </div>
      ) : null}
      {cursor || nextCursor ? (
        <nav aria-label="Paginacao" className="flex flex-wrap gap-3 pt-2">
          {cursor ? (
            <Link
              href="/vagas"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Primeira pagina
            </Link>
          ) : null}
          {nextCursor ? (
            <Link
              href={`/vagas/pagina/${encodeURIComponent(nextCursor)}`}
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Proxima pagina
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

export function PublicJobsFallback() {
  return (
    <div className="mt-8 rounded-lg bg-white p-6 text-sm text-slate-500 ring-1 ring-slate-200">
      Carregando vagas...
    </div>
  );
}

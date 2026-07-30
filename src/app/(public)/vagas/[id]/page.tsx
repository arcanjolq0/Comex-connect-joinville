import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/status-badge";
import { applyToJob } from "@/lib/actions";
import { getPublicJob } from "@/lib/data";
import { applicationStatusLabels, workModeLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";

export default function PublicJobDetailsPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  return (
    <Suspense fallback={<JobDetailsFallback />}>
      <PublicJobDetails {...props} />
    </Suspense>
  );
}

async function PublicJobDetails({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { id } = await params;
  const job = await getPublicJob(id);

  if (!job) {
    notFound();
  }

  return (
    <main className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8">
      <article className="rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <StatusBadge tone="blue">{workModeLabels[job.workMode]}</StatusBadge>
        <h1 className="mt-4 text-3xl font-semibold text-slate-950">
          {job.title}
        </h1>
        <p className="mt-2 text-slate-600">
          {job.company.tradeName} · {job.location ?? "Local a combinar"}
        </p>
        <div className="mt-6 grid gap-6 text-sm leading-7 text-slate-700">
          <section>
            <h2 className="font-semibold text-slate-950">Descricao</h2>
            <p className="mt-2 whitespace-pre-line">{job.description}</p>
          </section>
          {job.requirements ? (
            <section>
              <h2 className="font-semibold text-slate-950">Requisitos</h2>
              <p className="mt-2 whitespace-pre-line">{job.requirements}</p>
            </section>
          ) : null}
          {job.responsibilities ? (
            <section>
              <h2 className="font-semibold text-slate-950">
                Responsabilidades
              </h2>
              <p className="mt-2 whitespace-pre-line">{job.responsibilities}</p>
            </section>
          ) : null}
          {job.benefits ? (
            <section>
              <h2 className="font-semibold text-slate-950">Beneficios</h2>
              <p className="mt-2 whitespace-pre-line">{job.benefits}</p>
            </section>
          ) : null}
        </div>
      </article>
      <aside className="h-fit rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-slate-950">Candidatura</h2>
        <dl className="mt-4 grid gap-3 text-sm">
          <div>
            <dt className="font-medium text-slate-500">Area</dt>
            <dd className="text-slate-900">
              {job.area?.name ?? "Nao informada"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Jornada</dt>
            <dd className="text-slate-900">{job.workload ?? "A combinar"}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Faixa</dt>
            <dd className="text-slate-900">
              {job.salaryRange ?? "A combinar"}
            </dd>
          </div>
          {job.closesAt ? (
            <div>
              <dt className="font-medium text-slate-500">Candidaturas ate</dt>
              <dd className="text-slate-900">
                {job.closesAt.toLocaleDateString("pt-BR")}
              </dd>
            </div>
          ) : null}
        </dl>
        <Suspense fallback={<ApplicationPanelFallback />}>
          <ApplicationPanel jobId={job.id} searchParams={searchParams} />
        </Suspense>
      </aside>
    </main>
  );
}

async function ApplicationPanel({
  jobId,
  searchParams,
}: {
  jobId: string;
  searchParams: Promise<{ erro?: string }>;
}) {
  const [session, query] = await Promise.all([
    getCurrentSession(),
    searchParams,
  ]);
  const existingApplication =
    session?.user.role === "STUDENT"
      ? await prisma.application.findFirst({
          where: {
            jobId,
            student: { userId: session.user.id },
          },
          select: { status: true },
        })
      : null;

  return (
    <>
      {query.erro === "indisponivel" ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          Esta vaga nao esta mais disponivel para candidaturas.
        </p>
      ) : null}
      {session?.user.role === "STUDENT" && !existingApplication ? (
        <form action={applyToJob} className="mt-5 grid gap-3">
          <input type="hidden" name="jobId" value={jobId} />
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Mensagem para a empresa
            <textarea
              name="coverLetter"
              className="rounded-md border border-slate-300 px-3 py-2"
              placeholder="Explique brevemente seu interesse na vaga."
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Enviar candidatura
          </button>
        </form>
      ) : null}
      {existingApplication ? (
        <div className="mt-5 rounded-md bg-slate-50 p-4 text-sm text-slate-700">
          Candidatura registrada:{" "}
          <strong>{applicationStatusLabels[existingApplication.status]}</strong>
        </div>
      ) : null}
      {!session ? (
        <div className="mt-5 grid gap-3">
          <Link
            href="/entrar"
            className="rounded-md bg-blue-700 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Entrar para candidatar-se
          </Link>
          <Link
            href="/criar-conta"
            className="rounded-md border border-slate-300 px-4 py-2 text-center text-sm font-semibold text-slate-800"
          >
            Criar conta de aluno
          </Link>
        </div>
      ) : null}
    </>
  );
}

function ApplicationPanelFallback() {
  return (
    <p className="mt-5 text-sm text-slate-500">
      Verificando sua candidatura...
    </p>
  );
}

function JobDetailsFallback() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-lg bg-white p-6 text-sm text-slate-500 ring-1 ring-slate-200">
        Carregando detalhes da vaga...
      </div>
    </main>
  );
}

import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { updateApplicationStatus } from "@/lib/actions";
import { nextRecruiterApplicationStatuses } from "@/lib/domain";
import { applicationStatusLabels } from "@/lib/labels";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function CompanyCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  const session = await requireRole(["COMPANY"]);
  const company = await prisma.companyProfile.findUnique({
    where: { userId: session.user.id },
    select: { approvalStatus: true },
  });

  if (
    session.user.status !== "ACTIVE" ||
    company?.approvalStatus !== "APPROVED"
  ) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-amber-900">
        Os candidatos ficam disponíveis apenas enquanto a empresa estiver
        aprovada.
      </div>
    );
  }

  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.application.findMany({
    where: {
      job: {
        status: { notIn: ["BLOCKED", "REJECTED"] },
        company: {
          userId: session.user.id,
          approvalStatus: "APPROVED",
          deletedAt: null,
        },
      },
    },
    select: {
      id: true,
      status: true,
      coverLetter: true,
      job: { select: { title: true } },
      student: {
        select: {
          user: { select: { name: true } },
          skills: { select: { skill: { select: { name: true } } } },
        },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: applications, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Candidatos</h1>
      <div className="grid gap-4">
        {applications.map((application) => (
          <article
            key={application.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">
                  {application.student.user.name}
                </h2>
                <p className="text-sm text-slate-500">
                  {application.job.title}
                </p>
              </div>
              <StatusBadge tone="blue">
                {applicationStatusLabels[application.status]}
              </StatusBadge>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Competencias:{" "}
              {application.student.skills
                .map((item) => item.skill.name)
                .join(", ") || "nao informadas"}
            </p>
            {application.coverLetter ? (
              <p className="mt-3 whitespace-pre-line rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                {application.coverLetter}
              </p>
            ) : null}
            {nextRecruiterApplicationStatuses(application.status).length > 0 ? (
              <form
                action={updateApplicationStatus}
                className="mt-4 grid gap-3 md:grid-cols-[220px_1fr_auto]"
              >
                <input
                  type="hidden"
                  name="applicationId"
                  value={application.id}
                />
                <select
                  name="status"
                  defaultValue=""
                  required
                  aria-label="Novo status"
                  className="rounded-md border border-slate-300 px-3 py-2"
                >
                  <option value="" disabled>
                    Selecione o novo status
                  </option>
                  {nextRecruiterApplicationStatuses(application.status).map(
                    (value) => (
                      <option key={value} value={value}>
                        {applicationStatusLabels[value]}
                      </option>
                    ),
                  )}
                </select>
                <input
                  name="note"
                  maxLength={1000}
                  aria-label="Observacao do historico"
                  placeholder="Observacao do historico"
                  className="rounded-md border border-slate-300 px-3 py-2"
                />
                <button
                  type="submit"
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Atualizar
                </button>
              </form>
            ) : null}
          </article>
        ))}
        {applications.length === 0 ? (
          <p className="text-slate-600">Nenhuma candidatura recebida.</p>
        ) : null}
      </div>
      <CursorPagination
        pathname="/empresa/candidatos"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

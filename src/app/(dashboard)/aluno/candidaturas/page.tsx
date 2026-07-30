import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { cancelApplication } from "@/lib/actions";
import { applicationStatusLabels } from "@/lib/labels";
import { canStudentCancelApplication } from "@/lib/domain";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  const session = await requireRole(["STUDENT"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.application.findMany({
    where: { student: { userId: session.user.id } },
    select: {
      id: true,
      status: true,
      job: {
        select: {
          title: true,
          company: { select: { tradeName: true } },
        },
      },
      histories: {
        select: { id: true, toStatus: true, note: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: applications, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Minhas candidaturas
      </h1>
      <div className="grid gap-4">
        {applications.map((application) => (
          <article
            key={application.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">
                  {application.job.title}
                </h2>
                <p className="text-sm text-slate-500">
                  {application.job.company.tradeName}
                </p>
              </div>
              <StatusBadge tone="blue">
                {applicationStatusLabels[application.status]}
              </StatusBadge>
            </div>
            <div className="mt-4 grid gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
              {application.histories.map((history) => (
                <p key={history.id}>
                  {applicationStatusLabels[history.toStatus]} ·{" "}
                  {history.note ?? "Sem observacao"}
                </p>
              ))}
            </div>
            {canStudentCancelApplication(application.status) ? (
              <form action={cancelApplication} className="mt-4">
                <input
                  type="hidden"
                  name="applicationId"
                  value={application.id}
                />
                <button
                  type="submit"
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancelar candidatura
                </button>
              </form>
            ) : null}
          </article>
        ))}
        {applications.length === 0 ? (
          <p className="text-slate-600">Nenhuma candidatura enviada.</p>
        ) : null}
      </div>
      <CursorPagination
        pathname="/aluno/candidaturas"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

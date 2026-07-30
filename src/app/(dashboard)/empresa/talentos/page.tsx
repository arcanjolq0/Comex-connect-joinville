import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { saveCandidate } from "@/lib/actions";
import { workModeLabels } from "@/lib/labels";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function TalentBankPage({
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
        O banco de talentos fica disponivel apenas para empresas aprovadas.
      </div>
    );
  }

  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.studentProfile.findMany({
    where: {
      visibleToCompanies: true,
      deletedAt: null,
      user: { status: "ACTIVE" },
    },
    select: {
      id: true,
      city: true,
      semester: true,
      summary: true,
      workMode: true,
      user: { select: { name: true } },
      skills: { select: { skill: { select: { name: true } } } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: students, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Banco de talentos
      </h1>
      <div className="grid gap-4">
        {students.map((student) => (
          <article
            key={student.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">
                  {student.user.name}
                </h2>
                <p className="text-sm text-slate-500">
                  {student.city ?? "Cidade nao informada"} ·{" "}
                  {student.semester ?? "-"}o semestre
                </p>
              </div>
              <StatusBadge tone="blue">
                {workModeLabels[student.workMode]}
              </StatusBadge>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {student.summary ?? "Resumo nao informado."}
            </p>
            <p className="mt-3 text-sm text-slate-600">
              Competencias:{" "}
              {student.skills.map((item) => item.skill.name).join(", ") ||
                "nao informadas"}
            </p>
            <form
              action={saveCandidate}
              className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]"
            >
              <input type="hidden" name="studentId" value={student.id} />
              <input
                name="note"
                maxLength={1000}
                aria-label="Nota interna"
                placeholder="Nota interna"
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Salvar candidato
              </button>
            </form>
          </article>
        ))}
        {students.length === 0 ? (
          <p className="text-slate-600">Nenhum talento disponivel.</p>
        ) : null}
      </div>
      <CursorPagination
        pathname="/empresa/talentos"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

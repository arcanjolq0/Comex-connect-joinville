import { CursorPagination } from "@/components/cursor-pagination";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function SavedCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  const session = await requireRole(["COMPANY"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.savedCandidate.findMany({
    where: {
      company: {
        userId: session.user.id,
        approvalStatus: "APPROVED",
        deletedAt: null,
      },
      student: {
        visibleToCompanies: true,
        deletedAt: null,
        user: { status: "ACTIVE", deletedAt: null },
      },
    },
    select: {
      id: true,
      note: true,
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
  const { items: saved, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Candidatos salvos
      </h1>
      <div className="grid gap-4">
        {saved.map((item) => (
          <article
            key={item.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <h2 className="text-lg font-semibold text-slate-950">
              {item.student.user.name}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {item.note ?? "Sem nota interna."}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {item.student.skills
                .map((skill) => skill.skill.name)
                .join(", ") || "Competencias nao informadas"}
            </p>
          </article>
        ))}
        {saved.length === 0 ? (
          <p className="text-slate-600">Nenhum candidato salvo.</p>
        ) : null}
      </div>
      <CursorPagination
        pathname="/empresa/salvos"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

import { CursorPagination } from "@/components/cursor-pagination";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const queryPromise = searchParams;
  await requireRole(["ADMIN"]);
  const cursor = normalizeCursor((await queryPromise).cursor);
  const rows = await prisma.studentProfile.findMany({
    select: {
      id: true,
      city: true,
      semester: true,
      user: { select: { name: true } },
      skills: { select: { skill: { select: { name: true } } } },
      _count: { select: { applications: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: students, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Alunos</h1>
      <div className="grid gap-3">
        {students.map((student) => (
          <article
            key={student.id}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <h2 className="font-semibold text-slate-950">
              {student.user.name}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {student.city ?? "Cidade nao informada"} ·{" "}
              {student.semester ?? "-"}o semestre
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {student.skills.map((item) => item.skill.name).join(", ") ||
                "Sem competencias cadastradas"}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {student._count.applications} candidatura(s)
            </p>
          </article>
        ))}
      </div>
      <CursorPagination
        pathname="/admin/alunos"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

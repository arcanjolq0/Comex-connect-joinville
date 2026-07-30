import { CursorPagination } from "@/components/cursor-pagination";
import { StatusBadge } from "@/components/status-badge";
import { suspendUser } from "@/lib/actions";
import { roleLabels, userStatusLabels } from "@/lib/labels";
import {
  getCursorPageArgs,
  normalizeCursor,
  toCursorPage,
} from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const session = await requireRole(["ADMIN"]);
  const cursor = normalizeCursor((await searchParams).cursor);
  const rows = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, status: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...getCursorPageArgs(cursor),
  });
  const { items: users, nextCursor } = toCursorPage(rows);

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Usuarios</h1>
      <div className="grid gap-3">
        {users.map((user) => (
          <article
            key={user.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 ring-1 ring-slate-200"
          >
            <div>
              <p className="font-semibold text-slate-950">{user.name}</p>
              <p className="text-sm text-slate-500">
                {user.email} · {roleLabels[user.role]}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={user.status === "ACTIVE" ? "green" : "amber"}>
                {userStatusLabels[user.status]}
              </StatusBadge>
              {user.id !== session.user.id && user.status !== "SUSPENDED" ? (
                <form action={suspendUser}>
                  <input type="hidden" name="userId" value={user.id} />
                  <button
                    type="submit"
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
                  >
                    Suspender
                  </button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      <CursorPagination
        pathname="/admin/usuarios"
        currentCursor={cursor}
        nextCursor={nextCursor}
      />
    </div>
  );
}

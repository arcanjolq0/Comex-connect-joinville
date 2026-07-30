import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminReportsPage() {
  await requireRole(["ADMIN"]);
  const byStatus = await prisma.application.groupBy({
    by: ["status"],
    _count: { status: true },
  });
  const jobsByStatus = await prisma.job.groupBy({
    by: ["status"],
    _count: { status: true },
  });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Relatorios basicos</h1>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Candidaturas por status</h2>
        <div className="mt-4 grid gap-2">
          {byStatus.map((item) => (
            <p key={item.status} className="text-sm text-slate-700">{item.status}: {item._count.status}</p>
          ))}
        </div>
      </section>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Vagas por status</h2>
        <div className="mt-4 grid gap-2">
          {jobsByStatus.map((item) => (
            <p key={item.status} className="text-sm text-slate-700">{item.status}: {item._count.status}</p>
          ))}
        </div>
      </section>
    </div>
  );
}

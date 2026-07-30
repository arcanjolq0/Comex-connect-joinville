import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function AdminDashboardPage() {
  await requireRole(["ADMIN"]);
  const [users, students, companiesPending, jobsPending, applications] =
    await Promise.all([
      prisma.user.count(),
      prisma.studentProfile.count(),
      prisma.companyProfile.count({ where: { approvalStatus: "PENDING" } }),
      prisma.job.count({ where: { status: "PENDING_APPROVAL" } }),
      prisma.application.count(),
    ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">
          Dashboard administrativo
        </h1>
        <p className="mt-2 text-slate-600">
          Acompanhe aprovacao, usuarios e indicadores basicos.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-5">
        {[
          ["Usuarios", users],
          ["Alunos", students],
          ["Empresas pendentes", companiesPending],
          ["Vagas pendentes", jobsPending],
          ["Candidaturas", applications],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/admin/empresas/aprovacao" className="rounded-lg bg-white p-5 ring-1 ring-slate-200 hover:ring-blue-300">
          <h2 className="font-semibold text-slate-950">Aprovar empresas</h2>
          <p className="mt-2 text-sm text-slate-600">Validar empresas antes de liberar acesso completo.</p>
        </Link>
        <Link href="/admin/vagas/aprovacao" className="rounded-lg bg-white p-5 ring-1 ring-slate-200 hover:ring-blue-300">
          <h2 className="font-semibold text-slate-950">Aprovar vagas</h2>
          <p className="mt-2 text-sm text-slate-600">Revisar vagas antes da publicacao para alunos.</p>
        </Link>
      </div>
    </div>
  );
}

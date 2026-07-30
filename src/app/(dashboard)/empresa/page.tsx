import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { companyStatusLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function CompanyDashboardPage() {
  const session = await requireRole(["COMPANY"]);
  const company = await prisma.companyProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      id: true,
      approvalStatus: true,
      jobs: {
        select: {
          id: true,
          title: true,
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      _count: { select: { jobs: true, savedCandidates: true } },
    },
  });

  const applications = company
    ? await prisma.application.count({
        where: { job: { companyId: company.id } },
      })
    : 0;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-slate-950">
            Dashboard da empresa
          </h1>
          <p className="mt-2 text-slate-600">
            Gerencie vagas, candidatos e banco de talentos.
          </p>
        </div>
        {company ? (
          <StatusBadge
            tone={company.approvalStatus === "APPROVED" ? "green" : "amber"}
          >
            {companyStatusLabels[company.approvalStatus]}
          </StatusBadge>
        ) : null}
      </div>
      {company?.approvalStatus !== "APPROVED" ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Empresas pendentes podem editar o perfil, mas so publicam vagas e
          acessam dados completos apos aprovacao administrativa.
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Vagas", company?._count.jobs ?? 0],
          ["Candidaturas", applications],
          ["Candidatos salvos", company?._count.savedCandidates ?? 0],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg bg-white p-5 ring-1 ring-slate-200"
          >
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-slate-950">
              {value}
            </p>
          </div>
        ))}
      </div>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-950">
            Vagas recentes
          </h2>
          <Link
            href="/empresa/vagas/nova"
            className="text-sm font-semibold text-blue-700"
          >
            Criar vaga
          </Link>
        </div>
        <div className="mt-4 grid gap-3">
          {company?.jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-md border border-slate-200 p-4"
            >
              <p className="font-medium text-slate-950">{job.title}</p>
              <p className="text-sm text-slate-500">
                {job._count.applications} candidatura(s)
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

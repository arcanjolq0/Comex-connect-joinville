import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { applicationStatusLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentDashboardPage() {
  const session = await requireRole(["STUDENT"]);
  const [student, openJobs] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { userId: session.user.id },
      select: {
        _count: { select: { skills: true, applications: true } },
        applications: {
          select: {
            id: true,
            status: true,
            job: {
              select: {
                title: true,
                company: { select: { tradeName: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    }),
    prisma.job.count({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }],
        company: {
          approvalStatus: "APPROVED",
          deletedAt: null,
          user: { status: "ACTIVE", deletedAt: null },
        },
      },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">
          Dashboard do aluno
        </h1>
        <p className="mt-2 text-slate-600">
          Acompanhe seu perfil, vagas abertas e candidaturas.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Vagas abertas", openJobs],
          ["Competencias", student?._count.skills ?? 0],
          ["Candidaturas", student?._count.applications ?? 0],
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
            Candidaturas recentes
          </h2>
          <Link
            href="/aluno/vagas"
            className="text-sm font-semibold text-blue-700"
          >
            Buscar vagas
          </Link>
        </div>
        <div className="mt-4 grid gap-3">
          {student?.applications.map((application) => (
            <div
              key={application.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 p-4"
            >
              <div>
                <p className="font-medium text-slate-950">
                  {application.job.title}
                </p>
                <p className="text-sm text-slate-500">
                  {application.job.company.tradeName}
                </p>
              </div>
              <StatusBadge tone="blue">
                {applicationStatusLabels[application.status]}
              </StatusBadge>
            </div>
          ))}
          {!student?.applications.length ? (
            <p className="text-sm text-slate-600">
              Voce ainda nao enviou candidaturas.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}

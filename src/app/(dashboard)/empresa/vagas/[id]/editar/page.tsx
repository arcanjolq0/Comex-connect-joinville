import { notFound } from "next/navigation";
import { updateJob } from "@/lib/actions";
import { getProfessionalAreas } from "@/lib/data";
import { workModeLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function EditCompanyJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole(["COMPANY"]);
  const { id } = await params;
  const [job, areas] = await Promise.all([
    prisma.job.findFirst({ where: { id, company: { userId: session.user.id } } }),
    getProfessionalAreas(),
  ]);

  if (!job) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Editar vaga</h1>
      {job.status === "PUBLISHED" ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Alterações em uma vaga publicada serão enviadas novamente para aprovação.
        </p>
      ) : null}
      <form action={updateJob} className="grid gap-5 rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <input type="hidden" name="jobId" value={job.id} />
        <input name="title" required defaultValue={job.title} className="rounded-md border border-slate-300 px-3 py-2" />
        <div className="grid gap-4 md:grid-cols-2">
          <select name="areaId" defaultValue={job.areaId ?? ""} className="rounded-md border border-slate-300 px-3 py-2">
            <option value="">Area profissional</option>
            {areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
          </select>
          <select name="workMode" defaultValue={job.workMode} className="rounded-md border border-slate-300 px-3 py-2">
            {Object.entries(workModeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <textarea name="description" required defaultValue={job.description} className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="requirements" defaultValue={job.requirements ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="responsibilities" defaultValue={job.responsibilities ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="benefits" defaultValue={job.benefits ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        <div className="grid gap-4 md:grid-cols-3">
          <input name="location" defaultValue={job.location ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="workload" defaultValue={job.workload ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="salaryRange" defaultValue={job.salaryRange ?? ""} className="rounded-md border border-slate-300 px-3 py-2" />
        </div>
        <label className="grid max-w-xs gap-1 text-sm font-medium text-slate-700">
          Receber candidaturas até
          <input
            name="closesAt"
            type="date"
            defaultValue={job.closesAt?.toISOString().slice(0, 10) ?? ""}
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </label>
        <button type="submit" className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Salvar vaga</button>
      </form>
    </div>
  );
}

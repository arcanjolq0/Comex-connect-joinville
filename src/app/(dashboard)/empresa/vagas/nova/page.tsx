import { createJob } from "@/lib/actions";
import { getProfessionalAreas } from "@/lib/data";
import { workModeLabels } from "@/lib/labels";
import { requireRole } from "@/lib/session";

export default async function NewCompanyJobPage() {
  await requireRole(["COMPANY"]);
  const areas = await getProfessionalAreas();

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Criar vaga</h1>
      <form action={createJob} className="grid gap-5 rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <input name="title" required placeholder="Titulo da vaga" className="rounded-md border border-slate-300 px-3 py-2" />
        <div className="grid gap-4 md:grid-cols-2">
          <select name="areaId" className="rounded-md border border-slate-300 px-3 py-2">
            <option value="">Area profissional</option>
            {areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
          </select>
          <select name="workMode" defaultValue="HYBRID" className="rounded-md border border-slate-300 px-3 py-2">
            {Object.entries(workModeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <textarea name="description" required placeholder="Descricao" className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="requirements" placeholder="Requisitos" className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="responsibilities" placeholder="Responsabilidades" className="rounded-md border border-slate-300 px-3 py-2" />
        <textarea name="benefits" placeholder="Beneficios" className="rounded-md border border-slate-300 px-3 py-2" />
        <div className="grid gap-4 md:grid-cols-3">
          <input name="location" placeholder="Local" className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="workload" placeholder="Carga horaria" className="rounded-md border border-slate-300 px-3 py-2" />
          <input name="salaryRange" placeholder="Faixa salarial" className="rounded-md border border-slate-300 px-3 py-2" />
        </div>
        <label className="grid max-w-xs gap-1 text-sm font-medium text-slate-700">
          Receber candidaturas até
          <input name="closesAt" type="date" className="rounded-md border border-slate-300 px-3 py-2" />
        </label>
        <button type="submit" className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Enviar para aprovacao</button>
      </form>
    </div>
  );
}

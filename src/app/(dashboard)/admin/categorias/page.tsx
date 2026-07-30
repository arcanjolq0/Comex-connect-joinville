import { createProfessionalArea } from "@/lib/actions";
import { getProfessionalAreas } from "@/lib/data";
import { requireRole } from "@/lib/session";

export default async function AdminCategoriesPage() {
  await requireRole(["ADMIN"]);
  const areas = await getProfessionalAreas();

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Categorias</h1>
      <form action={createProfessionalArea} className="grid gap-3 rounded-lg bg-white p-5 ring-1 ring-slate-200 md:grid-cols-[1fr_auto]">
        <input name="name" required placeholder="Nova area profissional" className="rounded-md border border-slate-300 px-3 py-2" />
        <button type="submit" className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Adicionar</button>
      </form>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => (
          <div key={area.id} className="rounded-md bg-white p-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200">{area.name}</div>
        ))}
      </div>
    </div>
  );
}

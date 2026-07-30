import { createSkill } from "@/lib/actions";
import { getSkills } from "@/lib/data";
import { requireRole } from "@/lib/session";

export default async function AdminSkillsPage() {
  await requireRole(["ADMIN"]);
  const skills = await getSkills();

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Competencias</h1>
      <form action={createSkill} className="grid gap-3 rounded-lg bg-white p-5 ring-1 ring-slate-200 md:grid-cols-[1fr_auto]">
        <input name="name" required placeholder="Nova competencia" className="rounded-md border border-slate-300 px-3 py-2" />
        <button type="submit" className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Adicionar</button>
      </form>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((skill) => (
          <div key={skill.id} className="rounded-md bg-white p-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200">{skill.name}</div>
        ))}
      </div>
    </div>
  );
}

import { addStudentSkill, removeStudentSkill } from "@/lib/actions";
import { getSkills } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentSkillsPage() {
  const session = await requireRole(["STUDENT"]);
  const [student, skills] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { userId: session.user.id },
      select: {
        skills: {
          select: {
            id: true,
            level: true,
            skill: { select: { name: true } },
          },
        },
      },
    }),
    getSkills(),
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">Competencias</h1>
        <p className="mt-2 text-slate-600">
          Cadastre competencias e niveis para seu curriculo.
        </p>
      </div>
      <form
        action={addStudentSkill}
        className="grid gap-4 rounded-lg bg-white p-5 ring-1 ring-slate-200 md:grid-cols-[1fr_180px_auto]"
      >
        <select
          name="skillId"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        >
          {skills.map((skill) => (
            <option key={skill.id} value={skill.id}>
              {skill.name}
            </option>
          ))}
        </select>
        <input
          name="level"
          placeholder="Basico, intermediario..."
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        <button
          type="submit"
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Adicionar
        </button>
      </form>
      <div className="grid gap-3">
        {student?.skills.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 ring-1 ring-slate-200"
          >
            <div>
              <p className="font-medium text-slate-950">{item.skill.name}</p>
              <p className="text-sm text-slate-500">
                {item.level ?? "Nivel nao informado"}
              </p>
            </div>
            <form action={removeStudentSkill}>
              <input type="hidden" name="studentSkillId" value={item.id} />
              <button
                type="submit"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                Remover
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}

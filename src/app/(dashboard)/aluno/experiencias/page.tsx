import { addExperience } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentExperiencesPage() {
  const session = await requireRole(["STUDENT"]);
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      experiences: {
        select: {
          id: true,
          roleTitle: true,
          companyName: true,
          description: true,
        },
        orderBy: { startDate: "desc" },
      },
    },
  });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Experiencias</h1>
      <form
        action={addExperience}
        className="grid gap-4 rounded-lg bg-white p-5 ring-1 ring-slate-200"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <input
            name="companyName"
            required
            placeholder="Empresa"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
          <input
            name="roleTitle"
            required
            placeholder="Cargo ou atividade"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
        <textarea
          name="description"
          placeholder="Descricao das atividades"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm text-slate-700">
            Inicio
            <input
              name="startDate"
              type="date"
              required
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm text-slate-700">
            Fim
            <input
              name="endDate"
              type="date"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
        <label className="flex gap-2 text-sm text-slate-700">
          <input name="current" type="checkbox" /> Experiencia atual
        </label>
        <button
          type="submit"
          className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Adicionar experiencia
        </button>
      </form>
      <div className="grid gap-3">
        {student?.experiences.map((item) => (
          <article
            key={item.id}
            className="rounded-lg bg-white p-4 ring-1 ring-slate-200"
          >
            <h2 className="font-semibold text-slate-950">{item.roleTitle}</h2>
            <p className="text-sm text-slate-500">{item.companyName}</p>
            {item.description ? (
              <p className="mt-2 text-sm text-slate-700">{item.description}</p>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}

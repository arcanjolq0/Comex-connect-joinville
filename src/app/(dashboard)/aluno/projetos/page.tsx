import { addAcademicProject } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentProjectsPage() {
  const session = await requireRole(["STUDENT"]);
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      projects: {
        select: { id: true, title: true, description: true, role: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Projetos academicos
      </h1>
      <form
        action={addAcademicProject}
        className="grid gap-4 rounded-lg bg-white p-5 ring-1 ring-slate-200"
      >
        <input
          name="title"
          required
          placeholder="Titulo do projeto"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        <textarea
          name="description"
          required
          placeholder="Descricao"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        <div className="grid gap-4 md:grid-cols-2">
          <input
            name="role"
            placeholder="Seu papel"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
          <input
            name="link"
            placeholder="Link"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Adicionar projeto
        </button>
      </form>
      <div className="grid gap-3">
        {student?.projects.map((item) => (
          <article
            key={item.id}
            className="rounded-lg bg-white p-4 ring-1 ring-slate-200"
          >
            <h2 className="font-semibold text-slate-950">{item.title}</h2>
            <p className="mt-2 text-sm text-slate-700">{item.description}</p>
            {item.role ? (
              <p className="mt-2 text-sm text-slate-500">Papel: {item.role}</p>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}

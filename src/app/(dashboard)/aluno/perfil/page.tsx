import { updateStudentProfile } from "@/lib/actions";
import { workModeLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentProfilePage() {
  const session = await requireRole(["STUDENT"]);
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      city: true,
      semester: true,
      availability: true,
      workMode: true,
      summary: true,
      phone: true,
      linkedinUrl: true,
      visibleToCompanies: true,
      user: { select: { name: true } },
    },
  });

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">Meu perfil</h1>
        <p className="mt-2 text-slate-600">
          Dados basicos usados no curriculo e nas candidaturas.
        </p>
      </div>
      <form
        action={updateStudentProfile}
        className="grid gap-5 rounded-lg bg-white p-6 ring-1 ring-slate-200"
      >
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Nome completo
          <input
            name="name"
            defaultValue={student?.user.name ?? session.user.name ?? ""}
            required
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Cidade
            <input
              name="city"
              defaultValue={student?.city ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Semestre
            <input
              name="semester"
              type="number"
              min="1"
              max="12"
              defaultValue={student?.semester ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Disponibilidade de horarios
            <input
              name="availability"
              defaultValue={student?.availability ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Modelo de trabalho
            <select
              name="workMode"
              defaultValue={student?.workMode ?? "FLEXIBLE"}
              className="rounded-md border border-slate-300 px-3 py-2"
            >
              {Object.entries(workModeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Resumo profissional
          <textarea
            name="summary"
            defaultValue={student?.summary ?? ""}
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Telefone
            <input
              name="phone"
              defaultValue={student?.phone ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            LinkedIn
            <input
              name="linkedinUrl"
              defaultValue={student?.linkedinUrl ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
        <label className="flex gap-2 text-sm text-slate-700">
          <input
            name="visibleToCompanies"
            type="checkbox"
            defaultChecked={student?.visibleToCompanies ?? true}
          />
          Permitir que empresas aprovadas encontrem meu perfil no banco de
          talentos.
        </label>
        <button
          type="submit"
          className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Salvar perfil
        </button>
      </form>
    </div>
  );
}

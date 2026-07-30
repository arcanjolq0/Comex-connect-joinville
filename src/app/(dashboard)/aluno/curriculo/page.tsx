import { workModeLabels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentResumePage() {
  const session = await requireRole(["STUDENT"]);
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      city: true,
      semester: true,
      workMode: true,
      summary: true,
      user: { select: { name: true } },
      skills: {
        select: {
          id: true,
          level: true,
          skill: { select: { name: true } },
        },
      },
      languages: {
        select: {
          id: true,
          level: true,
          language: { select: { name: true } },
        },
      },
      experiences: {
        select: {
          id: true,
          roleTitle: true,
          companyName: true,
          description: true,
        },
      },
      projects: {
        select: { id: true, title: true, description: true },
      },
      certificates: {
        select: { id: true, name: true, issuer: true },
      },
    },
  });

  if (!student) {
    return (
      <p className="text-slate-600">
        Complete seu perfil para gerar o curriculo.
      </p>
    );
  }

  return (
    <article className="rounded-lg bg-white p-6 ring-1 ring-slate-200">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-3xl font-semibold text-slate-950">
          {student.user.name}
        </h1>
        <p className="mt-2 text-slate-600">
          {student.city ?? "Cidade nao informada"} · {student.semester ?? "-"}o
          semestre · {workModeLabels[student.workMode]}
        </p>
        {student.summary ? (
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-700">
            {student.summary}
          </p>
        ) : null}
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="font-semibold text-slate-950">Competencias</h2>
          <ul className="mt-3 grid gap-2 text-sm text-slate-700">
            {student.skills.map((item) => (
              <li key={item.id}>
                {item.skill.name} {item.level ? `· ${item.level}` : ""}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-semibold text-slate-950">Idiomas</h2>
          <ul className="mt-3 grid gap-2 text-sm text-slate-700">
            {student.languages.map((item) => (
              <li key={item.id}>
                {item.language.name} · {item.level}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-semibold text-slate-950">Experiencias</h2>
          <ul className="mt-3 grid gap-3 text-sm text-slate-700">
            {student.experiences.map((item) => (
              <li key={item.id}>
                <strong>{item.roleTitle}</strong> · {item.companyName}
                {item.description ? <p>{item.description}</p> : null}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-semibold text-slate-950">
            Projetos e certificados
          </h2>
          <ul className="mt-3 grid gap-3 text-sm text-slate-700">
            {student.projects.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </li>
            ))}
            {student.certificates.map((item) => (
              <li key={item.id}>
                <strong>{item.name}</strong> · {item.issuer}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}

import { addCertificate } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentCertificatesPage() {
  const session = await requireRole(["STUDENT"]);
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      certificates: {
        select: { id: true, name: true, issuer: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Certificados</h1>
      <form
        action={addCertificate}
        className="grid gap-4 rounded-lg bg-white p-5 ring-1 ring-slate-200"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <input
            name="name"
            required
            placeholder="Curso ou certificado"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
          <input
            name="issuer"
            required
            placeholder="Instituicao emissora"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm text-slate-700">
            Emissao
            <input
              name="issuedAt"
              type="date"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <input
            name="credentialUrl"
            placeholder="URL da credencial"
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Adicionar certificado
        </button>
      </form>
      <div className="grid gap-3">
        {student?.certificates.map((item) => (
          <article
            key={item.id}
            className="rounded-lg bg-white p-4 ring-1 ring-slate-200"
          >
            <h2 className="font-semibold text-slate-950">{item.name}</h2>
            <p className="text-sm text-slate-500">{item.issuer}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

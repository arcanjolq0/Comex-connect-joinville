import { deactivateOwnAccount } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function StudentSettingsPage() {
  const session = await requireRole(["STUDENT"]);
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold text-slate-950">Configuracoes</h1>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Privacidade do perfil</h2>
        <p className="mt-2 text-sm text-slate-600">
          Seu perfil esta {student?.visibleToCompanies ? "visivel" : "oculto"} para empresas aprovadas.
          Para alterar, use a pagina Meu perfil.
        </p>
      </section>
      <section className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-950">Desativar conta</h2>
        <p className="mt-2 text-sm text-slate-600">
          A desativacao bloqueia o login e registra exclusao logica do usuario.
        </p>
        <form action={deactivateOwnAccount} className="mt-4">
          <button type="submit" className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700">
            Desativar minha conta
          </button>
        </form>
      </section>
    </div>
  );
}

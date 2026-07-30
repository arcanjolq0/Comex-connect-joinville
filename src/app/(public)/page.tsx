import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";

const pillars = [
  "Perfis profissionais de alunos",
  "Vagas com aprovacao administrativa",
  "Candidaturas com historico de status",
  "Banco de talentos para empresas aprovadas",
];

export default function HomePage() {
  return (
    <main>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
          <div className="flex flex-col justify-center">
            <StatusBadge tone="blue">MVP local para Comercio Exterior</StatusBadge>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-normal text-slate-950 sm:text-5xl">
              Comex Connect Joinville
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              Uma plataforma objetiva para aproximar alunos da Univille de
              empresas que procuram estagiarios e profissionais iniciantes em
              comercio exterior, logistica internacional e areas relacionadas.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/vagas"
                className="rounded-md bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Ver vagas
              </Link>
              <Link
                href="/criar-conta"
                className="rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-300 hover:text-blue-800"
              >
                Criar conta
              </Link>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
            <div className="grid gap-4">
              {pillars.map((pillar, index) => (
                <div
                  key={pillar}
                  className="flex items-start gap-4 rounded-md bg-white p-4 ring-1 ring-slate-200"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-700 text-sm font-semibold text-white">
                    {index + 1}
                  </span>
                  <div>
                    <h2 className="font-semibold text-slate-950">{pillar}</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Fluxo simples, com dados organizados, permissao por perfil
                      e base pronta para expansoes futuras.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        {[
          ["Aluno", "Curriculo, competencias, idiomas e candidaturas."],
          ["Empresa", "Vagas, filtros de talentos e status de candidatos."],
          ["Administrador", "Aprovacoes, usuarios, vagas e indicadores."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
            <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

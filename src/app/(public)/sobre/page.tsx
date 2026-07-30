export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold text-slate-950">
        Sobre a plataforma
      </h1>
      <div className="mt-6 grid gap-5 text-slate-700">
        <p>
          O Comex Connect Joinville nasce como um MVP para organizar a ponte
          entre alunos de Comercio Exterior da Univille e empresas da regiao.
          A primeira versao evita recursos de rede social e concentra esforco
          em perfis, vagas, candidaturas, aprovacao e seguranca dos dados.
        </p>
        <p>
          Empresas aprovadas conseguem publicar vagas e acompanhar candidatos.
          Alunos conseguem manter um perfil profissional estruturado e usar
          esses dados como base para um curriculo. Administradores validam
          empresas, vagas e usuarios para manter a plataforma confiavel.
        </p>
      </div>
    </main>
  );
}

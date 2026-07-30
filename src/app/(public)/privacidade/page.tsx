export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold text-slate-950">
        Politica de privacidade
      </h1>
      <div className="mt-6 grid gap-4 text-sm leading-7 text-slate-700">
        <p>
          A plataforma coleta dados necessarios para perfis profissionais,
          vagas, candidaturas, aprovacao administrativa e seguranca. Dados de
          alunos so devem ser exibidos a empresas aprovadas e conforme as
          preferencias de visibilidade do aluno.
        </p>
        <p>
          Dados sensiveis nao devem aparecer em perfis publicos. A versao atual
          registra consentimentos, permite ocultar perfil de aluno e prepara a
          desativacao de conta.
        </p>
      </div>
    </main>
  );
}

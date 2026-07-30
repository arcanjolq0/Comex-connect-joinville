import { RegisterForm } from "@/components/forms/register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto grid max-w-2xl gap-6 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">Criar conta</h1>
        <p className="mt-2 text-slate-600">
          Alunos entram imediatamente. Empresas ficam pendentes ate a aprovacao
          administrativa.
        </p>
      </div>
      <div className="rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <RegisterForm />
      </div>
    </main>
  );
}

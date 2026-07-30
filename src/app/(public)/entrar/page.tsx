import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/login-form";

type LoginSearchParams = Promise<{ "conta-desativada"?: string }>;

export default function LoginPage({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold text-slate-950">Entrar</h1>
        <p className="mt-2 text-slate-600">
          Use uma conta cadastrada ou os usuarios de demonstracao do README.
        </p>
      </div>
      <div className="rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <Suspense
          fallback={
            <p className="text-sm text-slate-500">Carregando formulario...</p>
          }
        >
          <LoginPanel searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="text-sm text-slate-600">
        Ainda nao tem conta?{" "}
        <Link href="/criar-conta" className="font-semibold text-blue-700">
          Criar conta
        </Link>
      </p>
    </main>
  );
}

async function LoginPanel({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  const query = await searchParams;

  return (
    <>
      {query["conta-desativada"] ? (
        <p
          role="status"
          className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          Sua conta foi desativada e a sessao deixou de ter acesso ao sistema.
        </p>
      ) : null}
      <LoginForm />
    </>
  );
}

import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl place-content-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-semibold text-slate-950">Página não encontrada</h1>
      <p className="text-slate-600">O endereço informado não existe ou não está mais disponível.</p>
      <Link href="/" className="mx-auto rounded-md bg-blue-700 px-4 py-2 font-semibold text-white">
        Voltar ao início
      </Link>
    </main>
  );
}

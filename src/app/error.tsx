"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl place-content-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold text-slate-950">Não foi possível carregar esta página</h1>
      <p className="text-slate-600">O erro foi registrado. Tente novamente em instantes.</p>
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="mx-auto rounded-md bg-blue-700 px-4 py-2 font-semibold text-white"
      >
        Tentar novamente
      </button>
    </main>
  );
}

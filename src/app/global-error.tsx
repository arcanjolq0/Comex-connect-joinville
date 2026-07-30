"use client";

import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="pt-BR">
      <body>
        <main className="grid min-h-screen place-content-center gap-4 px-4 text-center">
          <h1 className="text-2xl font-semibold">O sistema encontrou um erro inesperado</h1>
          <p>Atualize a página ou tente novamente em instantes.</p>
          <button type="button" onClick={() => unstable_retry()}>
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}

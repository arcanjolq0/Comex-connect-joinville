import Link from "next/link";

export function CursorPagination({
  currentCursor,
  nextCursor,
  pathname,
}: {
  currentCursor?: string;
  nextCursor: string | null;
  pathname: string;
}) {
  if (!currentCursor && !nextCursor) {
    return null;
  }

  return (
    <nav aria-label="Paginacao" className="flex flex-wrap gap-3 pt-2">
      {currentCursor ? (
        <Link
          href={pathname}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
        >
          Primeira pagina
        </Link>
      ) : null}
      {nextCursor ? (
        <Link
          href={`${pathname}?cursor=${encodeURIComponent(nextCursor)}`}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Proxima pagina
        </Link>
      ) : null}
    </nav>
  );
}

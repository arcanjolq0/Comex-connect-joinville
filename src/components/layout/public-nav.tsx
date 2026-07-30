import Link from "next/link";

const links = [
  ["Sobre", "/sobre"],
  ["Vagas", "/vagas"],
  ["Entrar", "/entrar"],
  ["Criar conta", "/criar-conta"],
] as const;

export function PublicNav() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-lg font-semibold text-slate-950">
          Comex Connect Joinville
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="rounded-md px-3 py-2 font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}

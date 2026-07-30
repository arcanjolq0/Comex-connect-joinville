import Link from "next/link";
import { Suspense } from "react";
import type { Session } from "next-auth";
import { ActionFeedback } from "@/components/action-feedback";
import { dashboardLinks, roleLabels } from "@/lib/labels";
import { SignOutButton } from "@/components/layout/sign-out-button";

export function DashboardShell({
  session,
  children,
}: {
  session: Session;
  children: React.ReactNode;
}) {
  const links = dashboardLinks[session.user.role];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <Link href="/acesso" className="text-lg font-semibold text-slate-950">
              Comex Connect
            </Link>
            <p className="text-sm text-slate-500">
              {roleLabels[session.user.role]} · {session.user.name}
            </p>
          </div>
          <SignOutButton />
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_1fr] lg:px-8">
        <aside className="h-fit rounded-lg border border-slate-200 bg-white p-3">
          <nav className="grid gap-1">
            {links.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
              >
                {label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0">
          <Suspense fallback={null}>
            <ActionFeedback />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}

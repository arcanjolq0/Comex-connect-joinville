import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireSession } from "@/lib/session";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <AuthenticatedDashboard>{children}</AuthenticatedDashboard>
    </Suspense>
  );
}

async function AuthenticatedDashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return <DashboardShell session={session}>{children}</DashboardShell>;
}

function DashboardFallback() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-sm text-slate-500">
      Carregando painel...
    </div>
  );
}

import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";

export default function AccessRedirectPage() {
  return (
    <Suspense fallback={null}>
      <AccessRedirect />
    </Suspense>
  );
}

async function AccessRedirect() {
  const session = await requireSession();

  if (session.user.role === "ADMIN") {
    return redirect("/admin");
  }

  if (session.user.role === "COMPANY") {
    return redirect("/empresa");
  }

  return redirect("/aluno");
}

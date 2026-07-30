import { cache } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import type { UserRole } from "@/generated/prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const getCurrentSession = cache(async () => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      deletedAt: true,
    },
  });

  if (
    !user ||
    user.deletedAt ||
    user.status === "SUSPENDED" ||
    user.status === "DEACTIVATED" ||
    (user.status === "PENDING" && user.role !== "COMPANY")
  ) {
    return null;
  }

  session.user.id = user.id;
  session.user.name = user.name;
  session.user.email = user.email;
  session.user.role = user.role;
  session.user.status = user.status;

  return session;
});

export async function requireSession() {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/entrar");
  }

  return session;
}

export async function requireRole(roles: UserRole[]) {
  const session = await requireSession();

  if (!roles.includes(session.user.role)) {
    redirect("/acesso");
  }

  return session;
}

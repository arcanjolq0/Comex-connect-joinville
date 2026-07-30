import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import {
  PrismaClient,
  UserRole,
  UserStatus,
} from "../src/generated/prisma/client";

function required(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} deve ser definida para criar o administrador.`);
  }

  return value;
}

const connectionString = required("DATABASE_URL");
const name = required("ADMIN_NAME");
const email = required("ADMIN_EMAIL").toLowerCase();
const password = required("ADMIN_PASSWORD");

if (!email.includes("@")) {
  throw new Error("ADMIN_EMAIL deve ser um e-mail valido.");
}

if (password.length < 12) {
  throw new Error("ADMIN_PASSWORD deve ter pelo menos 12 caracteres.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const passwordHash = await hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      deletedAt: null,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
    create: {
      name,
      email,
      passwordHash,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  console.log(
    `Administrador pronto: ${admin.name} <${admin.email}> (${admin.status}).`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

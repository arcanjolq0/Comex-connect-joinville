import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import { loginSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getTrustedClientAddress } from "@/lib/request";

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000;
const DUMMY_PASSWORD_HASH =
  "$2b$12$dNy8hy1InJe/o0y4x72vv.w8EKc5v5jBvgLUrI2rTiSrey3SWYlJu";

function assertProductionAuthSecret() {
  const secret = process.env.NEXTAUTH_SECRET ?? "";

  if (
    process.env.NODE_ENV === "production" &&
    (secret.length < 32 ||
      /troque|replace|example|changeme|substitua/i.test(secret))
  ) {
    throw new Error(
      "NEXTAUTH_SECRET deve ser um segredo forte e exclusivo em producao.",
    );
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/entrar",
  },
  session: {
    strategy: "jwt",
  },
  providers: [
    {
      id: "credentials",
      name: "E-mail e senha",
      type: "credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials, request) {
        assertProductionAuthSecret();
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const clientAddress = getTrustedClientAddress(request.headers);
        const accountLimit = await consumeRateLimit({
          key: `login-account:${email}`,
          limit: 10,
          windowMs: 15 * 60 * 1000,
        });
        const addressLimit = await consumeRateLimit({
          key: `login-address:${clientAddress}`,
          limit: 50,
          windowMs: 15 * 60 * 1000,
        });

        if (!accountLimit.allowed || !addressLimit.allowed) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            role: true,
            status: true,
            deletedAt: true,
            lockedUntil: true,
          },
        });
        const validPassword = await compare(
          parsed.data.password,
          user?.passwordHash ?? DUMMY_PASSWORD_HASH,
        );

        if (
          !user ||
          user.deletedAt ||
          ["SUSPENDED", "DEACTIVATED"].includes(user.status) ||
          (user.lockedUntil && user.lockedUntil > new Date()) ||
          !validPassword
        ) {
          if (
            user &&
            !user.deletedAt &&
            !["SUSPENDED", "DEACTIVATED"].includes(user.status) &&
            !validPassword
          ) {
            await prisma.$transaction(async (transaction) => {
              const updated = await transaction.user.update({
                where: { id: user.id },
                data: { failedLoginAttempts: { increment: 1 } },
                select: { failedLoginAttempts: true },
              });

              if (updated.failedLoginAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
                await transaction.user.update({
                  where: { id: user.id },
                  data: {
                    failedLoginAttempts: 0,
                    lockedUntil: new Date(Date.now() + LOGIN_LOCK_DURATION_MS),
                  },
                });
              }
            });
          }

          return null;
        }

        await prisma.user.update({
          where: { id: user.id },
          data: {
            lastLoginAt: new Date(),
            failedLoginAttempts: 0,
            lockedUntil: null,
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        };
      },
    },
  ],
  callbacks: {
    jwt({ token, user }) {
      assertProductionAuthSecret();
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.status = user.status;
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.status = token.status;
      }

      return session;
    },
  },
};

import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import type { UserRole } from "@/generated/prisma/client";
import { normalizeCnpj } from "@/lib/domain";
import { prisma } from "@/lib/prisma";
import { POLICY_VERSION } from "@/lib/policy";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getTrustedClientAddress } from "@/lib/request";
import { registerSchema } from "@/lib/validations";

const MAX_BODY_SIZE = 32_768;

class PayloadTooLargeError extends Error {}

async function readJsonBody(request: Request) {
  if (!request.body) {
    throw new SyntaxError("Corpo ausente.");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    size += value.byteLength;
    if (size > MAX_BODY_SIZE) {
      await reader.cancel();
      throw new PayloadTooLargeError();
    }

    text += decoder.decode(value, { stream: true });
  }

  text += decoder.decode();
  return JSON.parse(text) as unknown;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (contentLength > MAX_BODY_SIZE) {
    return NextResponse.json(
      { error: "A solicitacao excede o tamanho permitido." },
      { status: 413 },
    );
  }

  let body: unknown;

  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      return NextResponse.json(
        { error: "A solicitacao excede o tamanho permitido." },
        { status: 413 },
      );
    }

    return NextResponse.json(
      { error: "O corpo da solicitacao deve ser um JSON valido." },
      { status: 400 },
    );
  }

  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados invalidos para criar a conta." },
      { status: 400 },
    );
  }

  const clientAddress = getTrustedClientAddress(request.headers);
  const registrationLimit = await consumeRateLimit({
    key: `register:${clientAddress}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!registrationLimit.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas de cadastro. Aguarde e tente novamente." },
      {
        status: 429,
        headers: { "Retry-After": String(registrationLimit.retryAfterSeconds) },
      },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return NextResponse.json(
      { error: "Ja existe uma conta com este e-mail." },
      { status: 409 },
    );
  }

  const passwordHash = await hash(parsed.data.password, 12);
  const ipAddress = clientAddress.endsWith("client")
    ? undefined
    : clientAddress;
  const userAgent = request.headers.get("user-agent")?.slice(0, 500);
  let user: { id: string; role: UserRole };

  try {
    user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: parsed.data.role,
        status: parsed.data.role === "STUDENT" ? "ACTIVE" : "PENDING",
        studentProfile:
          parsed.data.role === "STUDENT"
            ? {
                create: {
                  visibleToCompanies: parsed.data.acceptedTalentBank,
                },
              }
            : undefined,
        companyProfile:
          parsed.data.role === "COMPANY"
            ? {
                create: {
                  legalName: parsed.data.legalName ?? "",
                  tradeName: parsed.data.tradeName ?? "",
                  cnpj: normalizeCnpj(parsed.data.cnpj ?? ""),
                  approvalStatus: "PENDING",
                },
              }
            : undefined,
        consents: {
          create: [
            {
              type: "TERMS",
              granted: true,
              policyVersion: POLICY_VERSION,
              ipAddress,
              userAgent,
            },
            {
              type: "PRIVACY",
              granted: true,
              policyVersion: POLICY_VERSION,
              ipAddress,
              userAgent,
            },
            ...(parsed.data.role === "STUDENT"
              ? [
                  {
                    type: "TALENT_BANK" as const,
                    granted: parsed.data.acceptedTalentBank,
                    policyVersion: POLICY_VERSION,
                    ipAddress,
                    userAgent,
                    revokedAt: parsed.data.acceptedTalentBank
                      ? undefined
                      : new Date(),
                  },
                ]
              : []),
          ],
        },
      },
      select: { id: true, role: true },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Ja existe uma conta com este e-mail ou CNPJ." },
        { status: 409 },
      );
    }

    throw error;
  }

  return NextResponse.json(
    {
      id: user.id,
      role: user.role,
      message:
        user.role === "COMPANY"
          ? "Conta criada e enviada para aprovacao."
          : "Conta criada com sucesso.",
    },
    { status: 201 },
  );
}

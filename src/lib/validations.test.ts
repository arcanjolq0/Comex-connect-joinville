import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  experienceSchema,
  jobSchema,
  registerSchema,
} from "@/lib/validations";

const baseRegistration = {
  name: "Maria da Silva",
  email: "maria@example.com",
  password: "Segura@123",
  acceptedTerms: true,
  acceptedTalentBank: false,
} as const;

describe("cadastro", () => {
  it("aceita aluno sem dados de empresa", () => {
    const result = registerSchema.safeParse({
      ...baseRegistration,
      role: "STUDENT",
    });

    assert.equal(result.success, true);
  });

  it("exige aceite expresso dos termos", () => {
    const result = registerSchema.safeParse({
      ...baseRegistration,
      role: "STUDENT",
      acceptedTerms: false,
    });

    assert.equal(result.success, false);
  });

  it("exige dados completos e CNPJ valido para empresa", () => {
    const incomplete = registerSchema.safeParse({
      ...baseRegistration,
      role: "COMPANY",
    });
    const complete = registerSchema.safeParse({
      ...baseRegistration,
      role: "COMPANY",
      legalName: "Empresa de Teste Ltda",
      tradeName: "Empresa Teste",
      cnpj: "11.222.333/0001-81",
    });

    assert.equal(incomplete.success, false);
    assert.equal(complete.success, true);
  });
});

describe("datas", () => {
  const baseJob = {
    title: "Analista de Comercio Exterior",
    description: "Descricao suficientemente detalhada para a vaga.",
    workMode: "HYBRID" as const,
  };

  it("rejeita prazo de vaga no passado", () => {
    const result = jobSchema.safeParse({
      ...baseJob,
      closesAt: new Date(Date.now() - 60_000),
    });

    assert.equal(result.success, false);
  });

  it("aceita prazo de vaga no futuro", () => {
    const result = jobSchema.safeParse({
      ...baseJob,
      closesAt: new Date(Date.now() + 60_000),
    });

    assert.equal(result.success, true);
  });

  it("interpreta a data civil como fim do dia em Sao Paulo", () => {
    const result = jobSchema.safeParse({
      ...baseJob,
      closesAt: "2035-07-20",
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.closesAt?.toISOString(), "2035-07-21T02:59:59.999Z");
    }
  });

  it("rejeita experiencia cuja data final precede a inicial", () => {
    const result = experienceSchema.safeParse({
      companyName: "Empresa Teste",
      roleTitle: "Estagiario",
      startDate: "2026-07-01",
      endDate: "2026-06-30",
      current: false,
    });

    assert.equal(result.success, false);
  });
});

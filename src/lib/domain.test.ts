import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applicationStatuses,
  canRecruiterTransitionApplication,
  canStudentCancelApplication,
  isBeforeClosingDate,
  isValidCnpj,
  nextRecruiterApplicationStatuses,
  normalizeCnpj,
  type ApplicationStatusValue,
} from "@/lib/domain";

const expectedRecruiterTransitions: Readonly<
  Record<ApplicationStatusValue, readonly ApplicationStatusValue[]>
> = {
  SENT: ["IN_REVIEW", "SHORTLISTED", "INTERVIEW", "APPROVED", "REJECTED"],
  IN_REVIEW: ["SHORTLISTED", "INTERVIEW", "APPROVED", "REJECTED"],
  SHORTLISTED: ["IN_REVIEW", "INTERVIEW", "APPROVED", "REJECTED"],
  INTERVIEW: ["IN_REVIEW", "SHORTLISTED", "APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
  CANCELLED_BY_STUDENT: [],
};

describe("regras de candidatura", () => {
  it("expoe exatamente os proximos estados permitidos para cada estado", () => {
    for (const status of applicationStatuses) {
      assert.deepEqual(
        nextRecruiterApplicationStatuses(status),
        expectedRecruiterTransitions[status],
        `transicoes inesperadas a partir de ${status}`,
      );
    }
  });

  it("valida todas as combinacoes de transicao da empresa", () => {
    for (const from of applicationStatuses) {
      for (const to of applicationStatuses) {
        assert.equal(
          canRecruiterTransitionApplication(from, to),
          expectedRecruiterTransitions[from].includes(to),
          `resultado inesperado para ${from} -> ${to}`,
        );
      }
    }
  });

  it("permite os atalhos validos a partir de uma candidatura enviada", () => {
    for (const target of [
      "IN_REVIEW",
      "SHORTLISTED",
      "INTERVIEW",
      "APPROVED",
      "REJECTED",
    ] as const) {
      assert.equal(canRecruiterTransitionApplication("SENT", target), true);
    }
  });

  it("impede repeticao de estado e cancelamento em nome do aluno", () => {
    for (const status of applicationStatuses) {
      assert.equal(canRecruiterTransitionApplication(status, status), false);
      assert.equal(
        canRecruiterTransitionApplication(status, "CANCELLED_BY_STUDENT"),
        false,
      );
    }
  });

  it("torna aprovacao, rejeicao e cancelamento estados terminais", () => {
    for (const terminalStatus of [
      "APPROVED",
      "REJECTED",
      "CANCELLED_BY_STUDENT",
    ] as const) {
      assert.deepEqual(nextRecruiterApplicationStatuses(terminalStatus), []);

      for (const target of applicationStatuses) {
        assert.equal(
          canRecruiterTransitionApplication(terminalStatus, target),
          false,
        );
      }
    }
  });

  it("permite cancelamento estudantil somente nos estados nao terminais", () => {
    const expectedCancellable = new Set<ApplicationStatusValue>([
      "SENT",
      "IN_REVIEW",
      "SHORTLISTED",
      "INTERVIEW",
    ]);

    for (const status of applicationStatuses) {
      assert.equal(
        canStudentCancelApplication(status),
        expectedCancellable.has(status),
        `cancelamento estudantil inesperado em ${status}`,
      );
    }
  });
});

describe("validacao de CNPJ", () => {
  it("remove toda formatacao antes da validacao", () => {
    assert.equal(normalizeCnpj("11.222.333/0001-81"), "11222333000181");
    assert.equal(normalizeCnpj(" CNPJ: 45 723 174 0001 10 "), "45723174000110");
  });

  it("aceita CNPJs validos com e sem formatacao", () => {
    for (const cnpj of [
      "11.222.333/0001-81",
      "11222333000181",
      "45.723.174/0001-10",
      "45723174000110",
    ]) {
      assert.equal(isValidCnpj(cnpj), true, `CNPJ valido rejeitado: ${cnpj}`);
    }
  });

  it("rejeita todos os CNPJs formados pelo mesmo digito", () => {
    for (let digit = 0; digit <= 9; digit += 1) {
      assert.equal(isValidCnpj(String(digit).repeat(14)), false);
    }
  });

  it("rejeita tamanhos incorretos e entradas vazias", () => {
    for (const cnpj of ["", "123", "1122233300018", "112223330001810"] ) {
      assert.equal(isValidCnpj(cnpj), false);
    }
  });

  it("rejeita digitos verificadores adulterados", () => {
    for (const cnpj of [
      "11.222.333/0001-80",
      "11.222.333/0001-91",
      "45.723.174/0001-11",
      "12.345.678/0001-90",
    ]) {
      assert.equal(isValidCnpj(cnpj), false, `CNPJ invalido aceito: ${cnpj}`);
    }
  });
});

describe("prazo da vaga", () => {
  const now = new Date("2026-07-19T12:00:00.000Z");

  it("considera vagas sem prazo como abertas", () => {
    assert.equal(isBeforeClosingDate(null, now), true);
  });

  it("considera um prazo futuro como aberto", () => {
    assert.equal(
      isBeforeClosingDate(new Date("2026-07-19T12:00:00.001Z"), now),
      true,
    );
  });

  it("considera um prazo exatamente igual ao instante atual como encerrado", () => {
    assert.equal(isBeforeClosingDate(new Date(now), now), false);
  });

  it("considera um prazo passado como encerrado", () => {
    assert.equal(
      isBeforeClosingDate(new Date("2026-07-19T11:59:59.999Z"), now),
      false,
    );
  });
});

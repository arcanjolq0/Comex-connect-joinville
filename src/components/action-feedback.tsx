"use client";

import { useSearchParams } from "next/navigation";

const successMessages: ReadonlyArray<[string, string]> = [
  ["salvo", "Alterações salvas com sucesso."],
  ["salva", "Alterações salvas com sucesso."],
  ["criada", "Registro criado com sucesso."],
  ["enviada", "Candidatura enviada com sucesso."],
  ["cancelada", "Candidatura cancelada."],
  ["removida", "Registro removido."],
  ["encerrada", "Vaga encerrada."],
  ["aprovada", "Aprovação concluída."],
  ["rejeitada", "Rejeição concluída."],
  ["bloqueada", "Vaga bloqueada."],
  ["suspenso", "Usuário suspenso."],
  ["status", "Status atualizado."],
  ["candidatura-atualizada", "Candidatura atualizada."],
  ["revisao", "Alterações salvas e enviadas para nova aprovação."],
];

const errorMessages: Readonly<Record<string, string>> = {
  "auto-suspensao": "Não é permitido suspender a própria conta administrativa.",
  "cancelamento-invalido": "Esta candidatura já chegou a um estado final e não pode ser cancelada.",
  "candidato-indisponivel": "O candidato não está mais disponível no banco de talentos.",
  "candidatura-nao-encontrada": "A candidatura não foi encontrada ou não pertence à empresa.",
  "cnpj-duplicado": "Este CNPJ já está vinculado a outra empresa.",
  conflito: "O registro foi alterado por outra operação. Atualize a página e tente novamente.",
  "dados-invalidos": "Revise os dados informados e tente novamente.",
  "empresa-nao-encontrada": "A empresa não foi encontrada.",
  "empresa-pendente": "Esta operação exige uma empresa aprovada.",
  "estado-moderado": "A vaga foi bloqueada ou rejeitada e não pode ser alterada pela empresa.",
  "transicao-invalida": "A mudança de status solicitada não é permitida.",
  "usuario-nao-encontrado": "O usuário não foi encontrado.",
  "vaga-invalida": "A vaga não pode ser aprovada no estado atual.",
  "vaga-nao-encontrada": "A vaga não foi encontrada.",
};

export function ActionFeedback() {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("erro");
  const duplicate = searchParams.has("duplicada");
  const success = successMessages.find(([key]) => searchParams.has(key));

  const message = errorCode
    ? (errorMessages[errorCode] ?? "Não foi possível concluir a operação.")
    : duplicate
      ? "Você já se candidatou a esta vaga."
      : success?.[1];

  if (!message) {
    return null;
  }

  const isError = Boolean(errorCode || duplicate);

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live="polite"
      className={`mb-5 rounded-md border px-4 py-3 text-sm ${
        isError
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {message}
    </div>
  );
}

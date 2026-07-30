"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

type RegistrationRole = "STUDENT" | "COMPANY";

export function RegisterForm() {
  const router = useRouter();
  const [role, setRole] = useState<RegistrationRole>("STUDENT");
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const payload = {
      role,
      name: String(formData.get("name") ?? ""),
      email,
      password: String(formData.get("password") ?? ""),
      legalName:
        role === "COMPANY"
          ? String(formData.get("legalName") ?? "")
          : undefined,
      tradeName:
        role === "COMPANY"
          ? String(formData.get("tradeName") ?? "")
          : undefined,
      cnpj: role === "COMPANY" ? String(formData.get("cnpj") ?? "") : undefined,
      acceptedTerms: formData.get("acceptedTerms") === "on",
      acceptedTalentBank: formData.get("acceptedTalentBank") === "on",
    };

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setServerError(data?.error ?? "Nao foi possivel criar a conta.");
        setIsSubmitting(false);
        return;
      }

      router.push(`/entrar?email=${encodeURIComponent(email)}`);
    } catch {
      setServerError("Nao foi possivel conectar ao servidor. Tente novamente.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="sr-only">Tipo de conta</legend>
        <label className="rounded-md border border-slate-300 p-3 text-sm">
          <input
            name="role"
            type="radio"
            value="STUDENT"
            checked={role === "STUDENT"}
            onChange={() => setRole("STUDENT")}
            className="mr-2"
          />
          Aluno
        </label>
        <label className="rounded-md border border-slate-300 p-3 text-sm">
          <input
            name="role"
            type="radio"
            value="COMPANY"
            checked={role === "COMPANY"}
            onChange={() => setRole("COMPANY")}
            className="mr-2"
          />
          Empresa
        </label>
      </fieldset>
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Nome completo ou responsavel
        <input
          name="name"
          required
          minLength={3}
          maxLength={120}
          autoComplete="name"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        E-mail
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Senha
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>
      {role === "COMPANY" ? (
        <div className="grid gap-4 rounded-lg bg-slate-50 p-4">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Razao social
            <input
              name="legalName"
              required
              minLength={3}
              maxLength={180}
              autoComplete="organization"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Nome fantasia
            <input
              name="tradeName"
              required
              minLength={2}
              maxLength={120}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            CNPJ
            <input
              name="cnpj"
              required
              maxLength={18}
              inputMode="numeric"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
      ) : null}
      {role === "STUDENT" ? (
        <label className="flex gap-2 rounded-md border border-slate-200 p-3 text-sm text-slate-700">
          <input name="acceptedTalentBank" type="checkbox" />
          <span>
            Quero deixar meu perfil visivel para empresas aprovadas no banco de
            talentos. Posso retirar essa autorizacao a qualquer momento no meu
            perfil.
          </span>
        </label>
      ) : null}
      <div className="flex gap-2 text-sm text-slate-700">
        <label htmlFor="acceptedTerms" className="sr-only">
          Aceitar termos de uso e politica de privacidade
        </label>
        <input
          id="acceptedTerms"
          name="acceptedTerms"
          type="checkbox"
          required
          aria-describedby="acceptedTermsDescription"
        />
        <span id="acceptedTermsDescription">
          Aceito os{" "}
          <Link
            href="/termos"
            className="font-semibold text-blue-700 underline"
          >
            termos de uso
          </Link>{" "}
          e a{" "}
          <Link
            href="/privacidade"
            className="font-semibold text-blue-700 underline"
          >
            politica de privacidade
          </Link>
          .
        </span>
      </div>
      {serverError ? (
        <p role="alert" className="text-sm text-red-600">
          {serverError}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-md bg-blue-700 px-4 py-2 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isSubmitting ? "Criando..." : "Criar conta"}
      </button>
    </form>
  );
}

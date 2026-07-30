import { z } from "zod";
import { isValidCnpj, parseClosingDate } from "@/lib/domain";

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail valido."),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(128, "A senha deve ter no maximo 128 caracteres."),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(3, "Informe o nome completo.").max(120),
    email: z.string().trim().email("Informe um e-mail valido.").max(254),
    password: z
      .string()
      .min(8, "A senha deve ter pelo menos 8 caracteres.")
      .max(128, "A senha deve ter no maximo 128 caracteres."),
    role: z.enum(["STUDENT", "COMPANY"]),
    legalName: z.string().trim().max(180).optional(),
    tradeName: z.string().trim().max(120).optional(),
    cnpj: z
      .string()
      .trim()
      .refine((value) => !value || isValidCnpj(value), "Informe um CNPJ valido.")
      .optional(),
    acceptedTerms: z
      .boolean()
      .refine(
        (accepted) => accepted,
        "E necessario aceitar os termos e a politica de privacidade.",
      ),
    acceptedTalentBank: z.boolean(),
  })
  .superRefine((data, context) => {
    if (data.role !== "COMPANY") {
      return;
    }

    if (!data.legalName || data.legalName.length < 3) {
      context.addIssue({
        code: "custom",
        path: ["legalName"],
        message: "Informe a razao social.",
      });
    }

    if (!data.tradeName || data.tradeName.length < 2) {
      context.addIssue({
        code: "custom",
        path: ["tradeName"],
        message: "Informe o nome fantasia.",
      });
    }

    if (!data.cnpj) {
      context.addIssue({
        code: "custom",
        path: ["cnpj"],
        message: "Informe o CNPJ.",
      });
    }
  });

export const studentProfileSchema = z.object({
  name: z.string().trim().min(3).max(120),
  city: z.string().trim().max(120).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  availability: z.string().trim().max(300).optional(),
  workMode: z.enum(["ONSITE", "HYBRID", "REMOTE", "FLEXIBLE"]),
  summary: z.string().max(1000).optional(),
  phone: z.string().trim().max(30).optional(),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  visibleToCompanies: z.boolean(),
});

export const companyProfileSchema = z.object({
  legalName: z.string().trim().min(3).max(180),
  tradeName: z.string().trim().min(2).max(120),
  cnpj: z.string().trim().refine(isValidCnpj, "Informe um CNPJ valido."),
  address: z.string().trim().max(240).optional(),
  city: z.string().trim().max(120).optional(),
  state: z.string().trim().length(2).optional(),
  site: z.string().url().optional().or(z.literal("")),
  description: z.string().max(1500).optional(),
});

export const jobSchema = z.object({
  title: z.string().trim().min(5).max(160),
  areaId: z.string().optional(),
  description: z.string().trim().min(20).max(5000),
  requirements: z.string().trim().max(4000).optional(),
  responsibilities: z.string().trim().max(4000).optional(),
  benefits: z.string().trim().max(3000).optional(),
  location: z.string().trim().max(180).optional(),
  workMode: z.enum(["ONSITE", "HYBRID", "REMOTE", "FLEXIBLE"]),
  workload: z.string().trim().max(120).optional(),
  salaryRange: z.string().trim().max(120).optional(),
  closesAt: z.preprocess(
    (value) => (typeof value === "string" ? parseClosingDate(value) : value),
    z
      .date()
      .refine((date) => date.getTime() > Date.now(), "Informe uma data futura.")
      .optional(),
  ),
});

export const applicationSchema = z.object({
  jobId: z.string().min(1),
  coverLetter: z.string().max(1500).optional(),
});

export const recruiterApplicationStatusSchema = z.object({
  applicationId: z.string().min(1),
  status: z.enum([
    "IN_REVIEW",
    "SHORTLISTED",
    "INTERVIEW",
    "APPROVED",
    "REJECTED",
  ]),
  note: z.string().max(1000).optional(),
});

export const studentSkillSchema = z.object({
  skillId: z.string().min(1).max(100),
  level: z.string().trim().max(80).optional(),
});

export const experienceSchema = z
  .object({
    companyName: z.string().trim().min(2).max(160),
    roleTitle: z.string().trim().min(2).max(160),
    description: z.string().trim().max(2000).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date().optional(),
    current: z.boolean(),
  })
  .superRefine((data, context) => {
    if (data.endDate && data.endDate < data.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "A data final deve ser posterior a data inicial.",
      });
    }
  });

export const academicProjectSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(3000),
  role: z.string().trim().max(160).optional(),
  link: z.string().url().max(500).optional(),
});

export const certificateSchema = z.object({
  name: z.string().trim().min(2).max(180),
  issuer: z.string().trim().min(2).max(180),
  issuedAt: z.coerce.date().optional(),
  credentialUrl: z.string().url().max(500).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

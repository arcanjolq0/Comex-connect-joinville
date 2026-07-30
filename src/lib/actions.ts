"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  ApplicationStatus,
  AuditAction,
  CompanyApprovalStatus,
  ConsentType,
  JobStatus,
  UserStatus,
} from "@/generated/prisma/client";
import { CACHE_TAGS, publicJobCacheTag } from "@/lib/cache-tags";
import {
  canRecruiterTransitionApplication,
  canStudentCancelApplication,
  normalizeCnpj,
} from "@/lib/domain";
import { prisma } from "@/lib/prisma";
import { POLICY_VERSION } from "@/lib/policy";
import { requireRole } from "@/lib/session";
import {
  academicProjectSchema,
  applicationSchema,
  certificateSchema,
  companyProfileSchema,
  experienceSchema,
  jobSchema,
  recruiterApplicationStatusSchema,
  studentSkillSchema,
  studentProfileSchema,
} from "@/lib/validations";

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function revalidatePublicJobs(jobId?: string) {
  updateTag(CACHE_TAGS.publicJobsList);
  revalidatePath("/vagas");

  if (jobId) {
    updateTag(publicJobCacheTag(jobId));
    revalidatePath(`/vagas/${jobId}`);
  } else {
    updateTag(CACHE_TAGS.publicJobs);
  }
}

function revalidatePublicJobsList() {
  updateTag(CACHE_TAGS.publicJobsList);
  revalidatePath("/vagas");
}

const formString = (formData: FormData, key: string) =>
  String(formData.get(key) ?? "").trim();

const isUniqueConstraintError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "P2002";

export async function updateStudentProfile(formData: FormData) {
  const session = await requireRole(["STUDENT"]);

  const result = studentProfileSchema.safeParse({
    name: formString(formData, "name"),
    city: formString(formData, "city") || undefined,
    semester: formString(formData, "semester") || undefined,
    availability: formString(formData, "availability") || undefined,
    workMode: formString(formData, "workMode"),
    summary: formString(formData, "summary") || undefined,
    phone: formString(formData, "phone") || undefined,
    linkedinUrl: formString(formData, "linkedinUrl") || "",
    visibleToCompanies: formData.get("visibleToCompanies") === "on",
  });

  if (!result.success) {
    redirect("/aluno/perfil?erro=dados-invalidos");
  }

  const parsed = result.data;

  const profileData = {
    city: parsed.city,
    semester: parsed.semester,
    availability: parsed.availability,
    workMode: parsed.workMode,
    summary: parsed.summary,
    phone: parsed.phone,
    linkedinUrl: parsed.linkedinUrl || null,
    visibleToCompanies: parsed.visibleToCompanies,
  };

  await prisma.$transaction([
    prisma.user.update({
      where: { id: session.user.id },
      data: { name: parsed.name },
    }),
    prisma.studentProfile.upsert({
      where: { userId: session.user.id },
      update: profileData,
      create: {
        userId: session.user.id,
        ...profileData,
      },
    }),
    prisma.consent.create({
      data: {
        userId: session.user.id,
        type: ConsentType.TALENT_BANK,
        granted: parsed.visibleToCompanies,
        policyVersion: POLICY_VERSION,
        revokedAt: parsed.visibleToCompanies ? null : new Date(),
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.UPDATE,
        entity: "StudentProfile",
        entityId: session.user.id,
      },
    }),
  ]);

  revalidatePath("/aluno");
  revalidatePath("/aluno/perfil");
  redirect("/aluno/perfil?salvo=1");
}

export async function updateCompanyProfile(formData: FormData) {
  const session = await requireRole(["COMPANY"]);

  const result = companyProfileSchema.safeParse({
    legalName: formString(formData, "legalName"),
    tradeName: formString(formData, "tradeName"),
    cnpj: formString(formData, "cnpj"),
    address: formString(formData, "address") || undefined,
    city: formString(formData, "city") || undefined,
    state: formString(formData, "state") || undefined,
    site: formString(formData, "site") || "",
    description: formString(formData, "description") || undefined,
  });

  if (!result.success) {
    redirect("/empresa/perfil?erro=dados-invalidos");
  }

  const parsed = result.data;

  const profileData = {
    legalName: parsed.legalName,
    tradeName: parsed.tradeName,
    cnpj: normalizeCnpj(parsed.cnpj),
    address: parsed.address,
    city: parsed.city,
    state: parsed.state?.toUpperCase(),
    site: parsed.site || null,
    description: parsed.description,
  };

  let duplicateCompany = false;
  let requiresReview = false;

  try {
    await prisma.$transaction(
      async (transaction) => {
        const existingCompany = await transaction.companyProfile.findUnique({
          where: { userId: session.user.id },
        });
        const currentReviewableData = existingCompany
          ? {
              legalName: existingCompany.legalName,
              tradeName: existingCompany.tradeName,
              cnpj: normalizeCnpj(existingCompany.cnpj),
              address: existingCompany.address ?? undefined,
              city: existingCompany.city ?? undefined,
              state: existingCompany.state ?? undefined,
              site: existingCompany.site,
              description: existingCompany.description ?? undefined,
            }
          : null;

        requiresReview =
          existingCompany?.approvalStatus === CompanyApprovalStatus.APPROVED &&
          JSON.stringify(currentReviewableData) !== JSON.stringify(profileData);

        const company = await transaction.companyProfile.upsert({
          where: { userId: session.user.id },
          update: {
            ...profileData,
            ...(requiresReview
              ? {
                  approvalStatus: CompanyApprovalStatus.PENDING,
                  approvedAt: null,
                  approvedById: null,
                }
              : {}),
          },
          create: {
            userId: session.user.id,
            ...profileData,
            approvalStatus: CompanyApprovalStatus.PENDING,
          },
        });

        if (!existingCompany || requiresReview) {
          await transaction.user.update({
            where: { id: session.user.id },
            data: { status: UserStatus.PENDING },
          });
        }

        await transaction.auditLog.create({
          data: {
            actorId: session.user.id,
            action: AuditAction.UPDATE,
            entity: "CompanyProfile",
            entityId: company.id,
            metadata: { sentToReview: requiresReview },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    duplicateCompany = true;
  }

  if (duplicateCompany) {
    redirect("/empresa/perfil?erro=cnpj-duplicado");
  }

  revalidatePath("/empresa");
  revalidatePath("/empresa/perfil");
  revalidatePublicJobs();
  redirect(
    requiresReview ? "/empresa/perfil?revisao=1" : "/empresa/perfil?salvo=1",
  );
}

export async function createJob(formData: FormData) {
  const session = await requireRole(["COMPANY"]);
  const company = await prisma.companyProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (
    session.user.status !== UserStatus.ACTIVE ||
    !company ||
    company.approvalStatus !== CompanyApprovalStatus.APPROVED
  ) {
    redirect("/empresa/vagas?erro=empresa-pendente");
  }

  const result = jobSchema.safeParse({
    title: formString(formData, "title"),
    areaId: formString(formData, "areaId") || undefined,
    description: formString(formData, "description"),
    requirements: formString(formData, "requirements") || undefined,
    responsibilities: formString(formData, "responsibilities") || undefined,
    benefits: formString(formData, "benefits") || undefined,
    location: formString(formData, "location") || undefined,
    workMode: formString(formData, "workMode"),
    workload: formString(formData, "workload") || undefined,
    salaryRange: formString(formData, "salaryRange") || undefined,
    closesAt: formString(formData, "closesAt") || undefined,
  });

  if (!result.success) {
    redirect("/empresa/vagas/nova?erro=dados-invalidos");
  }

  const parsed = result.data;

  if (
    parsed.areaId &&
    !(await prisma.professionalArea.findUnique({
      where: { id: parsed.areaId },
      select: { id: true },
    }))
  ) {
    redirect("/empresa/vagas/nova?erro=dados-invalidos");
  }

  await prisma.$transaction(async (transaction) => {
    const job = await transaction.job.create({
      data: {
        ...parsed,
        slug: `${slugify(parsed.title)}-${Date.now()}`,
        companyId: company.id,
        status: JobStatus.PENDING_APPROVAL,
      },
    });

    await transaction.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.CREATE,
        entity: "Job",
        entityId: job.id,
      },
    });
  });

  revalidatePath("/empresa/vagas");
  redirect("/empresa/vagas?criada=1");
}

export async function updateJob(formData: FormData) {
  const session = await requireRole(["COMPANY"]);
  const jobId = formString(formData, "jobId");
  const result = jobSchema.safeParse({
    title: formString(formData, "title"),
    areaId: formString(formData, "areaId") || undefined,
    description: formString(formData, "description"),
    requirements: formString(formData, "requirements") || undefined,
    responsibilities: formString(formData, "responsibilities") || undefined,
    benefits: formString(formData, "benefits") || undefined,
    location: formString(formData, "location") || undefined,
    workMode: formString(formData, "workMode"),
    workload: formString(formData, "workload") || undefined,
    salaryRange: formString(formData, "salaryRange") || undefined,
    closesAt: formString(formData, "closesAt") || undefined,
  });

  if (!result.success) {
    redirect(`/empresa/vagas/${jobId}/editar?erro=dados-invalidos`);
  }

  const parsed = result.data;

  if (
    parsed.areaId &&
    !(await prisma.professionalArea.findUnique({
      where: { id: parsed.areaId },
      select: { id: true },
    }))
  ) {
    redirect(`/empresa/vagas/${jobId}/editar?erro=dados-invalidos`);
  }

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      company: { userId: session.user.id },
    },
  });

  if (!job) {
    redirect("/empresa/vagas");
  }

  if (job.status === JobStatus.BLOCKED || job.status === JobStatus.REJECTED) {
    redirect(`/empresa/vagas/${job.id}/editar?erro=estado-moderado`);
  }

  const nextStatus =
    job.status === JobStatus.CLOSED
      ? JobStatus.CLOSED
      : JobStatus.PENDING_APPROVAL;

  const updated = await prisma.$transaction(async (transaction) => {
    const result = await transaction.job.updateMany({
      where: { id: job.id, status: job.status },
      data: {
        ...parsed,
        status: nextStatus,
        approvedAt: nextStatus === JobStatus.CLOSED ? job.approvedAt : null,
        approvedById: nextStatus === JobStatus.CLOSED ? job.approvedById : null,
      },
    });

    if (result.count === 0) {
      return false;
    }

    await transaction.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.UPDATE,
        entity: "Job",
        entityId: job.id,
        metadata: {
          previousStatus: job.status,
          nextStatus,
          sentToReview: job.status === JobStatus.PUBLISHED,
        },
      },
    });

    return true;
  });

  if (!updated) {
    redirect(`/empresa/vagas/${job.id}/editar?erro=conflito`);
  }

  revalidatePublicJobs(job.id);
  revalidatePath("/empresa/vagas");
  redirect(
    job.status === JobStatus.PUBLISHED
      ? "/empresa/vagas?revisao=1"
      : "/empresa/vagas?salva=1",
  );
}

export async function closeJob(formData: FormData) {
  const session = await requireRole(["COMPANY"]);
  const jobId = formString(formData, "jobId");

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      company: { userId: session.user.id },
      deletedAt: null,
      status: {
        in: [JobStatus.DRAFT, JobStatus.PENDING_APPROVAL, JobStatus.PUBLISHED],
      },
    },
  });

  if (!job) {
    redirect("/empresa/vagas?erro=vaga-nao-encontrada");
  }

  const closed = await prisma.$transaction(async (transaction) => {
    const result = await transaction.job.updateMany({
      where: { id: job.id, status: job.status },
      data: { status: JobStatus.CLOSED },
    });

    if (result.count === 0) {
      return false;
    }

    await transaction.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.STATUS_CHANGE,
        entity: "Job",
        entityId: job.id,
        metadata: { previousStatus: job.status, nextStatus: JobStatus.CLOSED },
      },
    });

    return true;
  });

  if (!closed) {
    redirect("/empresa/vagas?erro=conflito");
  }

  revalidatePath("/empresa/vagas");
  revalidatePublicJobs(job.id);
  redirect("/empresa/vagas?encerrada=1");
}

export async function applyToJob(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const result = applicationSchema.safeParse({
    jobId: formString(formData, "jobId"),
    coverLetter: formString(formData, "coverLetter") || undefined,
  });

  if (!result.success) {
    redirect("/vagas?erro=dados-invalidos");
  }

  const parsed = result.data;

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id, deletedAt: null },
  });

  if (!student) {
    redirect("/aluno/perfil");
  }

  const job = await prisma.job.findFirst({
    where: {
      id: parsed.jobId,
      status: JobStatus.PUBLISHED,
      deletedAt: null,
      OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }],
      company: {
        approvalStatus: CompanyApprovalStatus.APPROVED,
        deletedAt: null,
        user: { status: UserStatus.ACTIVE, deletedAt: null },
      },
    },
  });

  if (!job) {
    redirect(`/vagas/${parsed.jobId}?erro=indisponivel`);
  }

  const existing = await prisma.application.findUnique({
    where: {
      jobId_studentId: {
        jobId: job.id,
        studentId: student.id,
      },
    },
  });

  if (existing) {
    redirect("/aluno/candidaturas?duplicada=1");
  }

  let duplicateApplication = false;
  let unavailableDuringCommit = false;

  try {
    const created = await prisma.$transaction(async (transaction) => {
      const currentJob = await transaction.job.findFirst({
        where: {
          id: job.id,
          status: JobStatus.PUBLISHED,
          deletedAt: null,
          OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }],
          company: {
            approvalStatus: CompanyApprovalStatus.APPROVED,
            deletedAt: null,
            user: { status: UserStatus.ACTIVE, deletedAt: null },
          },
        },
        select: { id: true },
      });

      if (!currentJob) {
        return false;
      }

      const application = await transaction.application.create({
        data: {
          jobId: currentJob.id,
          studentId: student.id,
          coverLetter: parsed.coverLetter,
          status: ApplicationStatus.SENT,
        },
      });

      await transaction.applicationStatusHistory.create({
        data: {
          applicationId: application.id,
          toStatus: ApplicationStatus.SENT,
          changedById: session.user.id,
          note: "Candidatura enviada pelo aluno.",
        },
      });

      return true;
    });

    unavailableDuringCommit = !created;
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    duplicateApplication = true;
  }

  if (duplicateApplication) {
    redirect("/aluno/candidaturas?duplicada=1");
  }

  if (unavailableDuringCommit) {
    redirect(`/vagas/${parsed.jobId}?erro=indisponivel`);
  }

  revalidatePath("/aluno/candidaturas");
  revalidatePath("/empresa/candidatos");
  revalidatePublicJobsList();
  redirect("/aluno/candidaturas?enviada=1");
}

export async function cancelApplication(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const applicationId = formString(formData, "applicationId");
  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      student: { userId: session.user.id },
    },
  });

  if (!application) {
    redirect("/aluno/candidaturas");
  }

  if (!canStudentCancelApplication(application.status)) {
    redirect("/aluno/candidaturas?erro=cancelamento-invalido");
  }

  const cancelled = await prisma.$transaction(async (transaction) => {
    const updated = await transaction.application.updateMany({
      where: { id: application.id, status: application.status },
      data: {
        status: ApplicationStatus.CANCELLED_BY_STUDENT,
        withdrawnAt: new Date(),
      },
    });

    if (updated.count === 0) {
      return false;
    }

    await transaction.applicationStatusHistory.create({
      data: {
        applicationId: application.id,
        fromStatus: application.status,
        toStatus: ApplicationStatus.CANCELLED_BY_STUDENT,
        changedById: session.user.id,
        note: "Cancelada pelo aluno.",
      },
    });

    return true;
  });

  if (!cancelled) {
    redirect("/aluno/candidaturas?erro=conflito");
  }

  revalidatePath("/aluno/candidaturas");
  revalidatePath("/empresa/candidatos");
  redirect("/aluno/candidaturas?cancelada=1");
}

export async function addStudentSkill(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const result = studentSkillSchema.safeParse({
    skillId: formString(formData, "skillId"),
    level: formString(formData, "level") || undefined,
  });

  if (!result.success) {
    redirect("/aluno/competencias?erro=dados-invalidos");
  }

  const { skillId, level } = result.data;
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });
  const skill = await prisma.skill.findUnique({
    where: { id: skillId },
    select: { id: true },
  });

  if (!student || !skill) {
    redirect("/aluno/competencias?erro=dados-invalidos");
  }

  await prisma.studentSkill.upsert({
    where: {
      studentId_skillId: {
        studentId: student.id,
        skillId,
      },
    },
    update: { level },
    create: {
      studentId: student.id,
      skillId,
      level,
    },
  });

  revalidatePath("/aluno/competencias");
  redirect("/aluno/competencias?salva=1");
}

export async function removeStudentSkill(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const studentSkillId = formString(formData, "studentSkillId");

  await prisma.studentSkill.deleteMany({
    where: {
      id: studentSkillId,
      student: { userId: session.user.id },
    },
  });

  revalidatePath("/aluno/competencias");
  redirect("/aluno/competencias?removida=1");
}

export async function addExperience(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const result = experienceSchema.safeParse({
    companyName: formString(formData, "companyName"),
    roleTitle: formString(formData, "roleTitle"),
    description: formString(formData, "description") || undefined,
    startDate: formString(formData, "startDate"),
    endDate: formString(formData, "endDate") || undefined,
    current: formData.get("current") === "on",
  });

  if (!result.success) {
    redirect("/aluno/experiencias?erro=dados-invalidos");
  }

  const parsed = result.data;
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!student) {
    redirect("/aluno/perfil");
  }

  await prisma.experience.create({
    data: {
      studentId: student.id,
      companyName: parsed.companyName,
      roleTitle: parsed.roleTitle,
      description: parsed.description,
      startDate: parsed.startDate,
      endDate: parsed.current ? null : parsed.endDate,
      current: parsed.current,
    },
  });

  revalidatePath("/aluno/experiencias");
  redirect("/aluno/experiencias?salva=1");
}

export async function addAcademicProject(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const result = academicProjectSchema.safeParse({
    title: formString(formData, "title"),
    description: formString(formData, "description"),
    role: formString(formData, "role") || undefined,
    link: formString(formData, "link") || undefined,
  });

  if (!result.success) {
    redirect("/aluno/projetos?erro=dados-invalidos");
  }

  const parsed = result.data;
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!student) {
    redirect("/aluno/perfil");
  }

  await prisma.academicProject.create({
    data: {
      studentId: student.id,
      title: parsed.title,
      description: parsed.description,
      role: parsed.role,
      link: parsed.link,
    },
  });

  revalidatePath("/aluno/projetos");
  redirect("/aluno/projetos?salvo=1");
}

export async function addCertificate(formData: FormData) {
  const session = await requireRole(["STUDENT"]);
  const result = certificateSchema.safeParse({
    name: formString(formData, "name"),
    issuer: formString(formData, "issuer"),
    issuedAt: formString(formData, "issuedAt") || undefined,
    credentialUrl: formString(formData, "credentialUrl") || undefined,
  });

  if (!result.success) {
    redirect("/aluno/certificados?erro=dados-invalidos");
  }

  const parsed = result.data;
  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!student) {
    redirect("/aluno/perfil");
  }

  await prisma.certificate.create({
    data: {
      studentId: student.id,
      name: parsed.name,
      issuer: parsed.issuer,
      issuedAt: parsed.issuedAt,
      credentialUrl: parsed.credentialUrl,
    },
  });

  revalidatePath("/aluno/certificados");
  redirect("/aluno/certificados?salvo=1");
}

export async function saveCandidate(formData: FormData) {
  const session = await requireRole(["COMPANY"]);
  const studentId = formString(formData, "studentId");
  const note = formString(formData, "note") || undefined;
  const company = await prisma.companyProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (
    session.user.status !== UserStatus.ACTIVE ||
    !company ||
    company.approvalStatus !== CompanyApprovalStatus.APPROVED
  ) {
    redirect("/empresa/talentos?erro=empresa-pendente");
  }

  const student = await prisma.studentProfile.findFirst({
    where: {
      id: studentId,
      visibleToCompanies: true,
      deletedAt: null,
      user: { status: UserStatus.ACTIVE, deletedAt: null },
    },
    select: { id: true },
  });

  if (!student) {
    redirect("/empresa/talentos?erro=candidato-indisponivel");
  }

  if (note && note.length > 1000) {
    redirect("/empresa/talentos?erro=dados-invalidos");
  }

  await prisma.$transaction([
    prisma.savedCandidate.upsert({
      where: {
        companyId_studentId: {
          companyId: company.id,
          studentId: student.id,
        },
      },
      update: { note },
      create: {
        companyId: company.id,
        studentId: student.id,
        note,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.CREATE,
        entity: "SavedCandidate",
        entityId: student.id,
      },
    }),
  ]);

  revalidatePath("/empresa/salvos");
  redirect("/empresa/salvos?salvo=1");
}

export async function updateApplicationStatus(formData: FormData) {
  const session = await requireRole(["COMPANY", "ADMIN"]);
  const result = recruiterApplicationStatusSchema.safeParse({
    applicationId: formString(formData, "applicationId"),
    status: formString(formData, "status"),
    note: formString(formData, "note") || undefined,
  });

  if (!result.success) {
    redirect(
      session.user.role === "ADMIN"
        ? "/admin?erro=dados-invalidos"
        : "/empresa/candidatos?erro=dados-invalidos",
    );
  }

  const parsed = result.data;

  if (
    session.user.role === "COMPANY" &&
    session.user.status !== UserStatus.ACTIVE
  ) {
    redirect("/empresa/candidatos?erro=empresa-pendente");
  }

  const application = await prisma.application.findFirst({
    where: {
      id: parsed.applicationId,
      ...(session.user.role === "COMPANY"
        ? {
            job: {
              status: { notIn: [JobStatus.BLOCKED, JobStatus.REJECTED] },
              company: {
                userId: session.user.id,
                approvalStatus: CompanyApprovalStatus.APPROVED,
                deletedAt: null,
              },
            },
          }
        : {}),
    },
  });

  if (!application) {
    redirect(
      session.user.role === "ADMIN"
        ? "/admin?erro=candidatura-nao-encontrada"
        : "/empresa/candidatos?erro=candidatura-nao-encontrada",
    );
  }

  if (!canRecruiterTransitionApplication(application.status, parsed.status)) {
    redirect(
      session.user.role === "ADMIN"
        ? "/admin?erro=transicao-invalida"
        : "/empresa/candidatos?erro=transicao-invalida",
    );
  }

  const updated = await prisma.$transaction(async (transaction) => {
    const result = await transaction.application.updateMany({
      where: { id: application.id, status: application.status },
      data: { status: parsed.status },
    });

    if (result.count === 0) {
      return false;
    }

    await transaction.applicationStatusHistory.create({
      data: {
        applicationId: application.id,
        fromStatus: application.status,
        toStatus: parsed.status,
        changedById: session.user.id,
        note: parsed.note,
      },
    });

    return true;
  });

  if (!updated) {
    redirect(
      session.user.role === "ADMIN"
        ? "/admin?erro=conflito"
        : "/empresa/candidatos?erro=conflito",
    );
  }

  revalidatePath("/empresa/candidatos");
  revalidatePath("/aluno/candidaturas");
  revalidatePath("/admin");
  redirect(
    session.user.role === "ADMIN"
      ? "/admin?candidatura-atualizada=1"
      : "/empresa/candidatos?status=1",
  );
}

export async function approveCompany(formData: FormData) {
  const session = await requireRole(["ADMIN"]);
  const companyId = formString(formData, "companyId");

  const approved = await prisma.$transaction(
    async (transaction) => {
      const company = await transaction.companyProfile.findFirst({
        where: { id: companyId, deletedAt: null, user: { deletedAt: null } },
        select: { id: true, userId: true },
      });

      if (!company) {
        return false;
      }

      await transaction.companyProfile.update({
        where: { id: company.id },
        data: {
          approvalStatus: CompanyApprovalStatus.APPROVED,
          approvedAt: new Date(),
          approvedById: session.user.id,
        },
      });
      await transaction.user.update({
        where: { id: company.userId },
        data: { status: UserStatus.ACTIVE },
      });
      await transaction.auditLog.create({
        data: {
          actorId: session.user.id,
          action: AuditAction.APPROVE,
          entity: "CompanyProfile",
          entityId: company.id,
        },
      });

      return true;
    },
    { isolationLevel: "Serializable" },
  );

  if (!approved) {
    redirect("/admin/empresas/aprovacao?erro=empresa-nao-encontrada");
  }

  revalidatePath("/admin/empresas");
  revalidatePublicJobs();
  redirect("/admin/empresas/aprovacao?aprovada=1");
}

export async function rejectCompany(formData: FormData) {
  const session = await requireRole(["ADMIN"]);
  const companyId = formString(formData, "companyId");

  const company = await prisma.companyProfile.findUnique({
    where: { id: companyId },
    select: { id: true, userId: true },
  });

  if (!company) {
    redirect("/admin/empresas/aprovacao?erro=empresa-nao-encontrada");
  }

  await prisma.$transaction([
    prisma.companyProfile.update({
      where: { id: company.id },
      data: {
        approvalStatus: CompanyApprovalStatus.REJECTED,
        approvedAt: null,
        approvedById: null,
      },
    }),
    prisma.user.update({
      where: { id: company.userId },
      data: { status: UserStatus.SUSPENDED },
    }),
    prisma.job.updateMany({
      where: {
        companyId: company.id,
        status: { in: [JobStatus.PUBLISHED, JobStatus.PENDING_APPROVAL] },
      },
      data: { status: JobStatus.BLOCKED },
    }),
    prisma.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.REJECT,
        entity: "CompanyProfile",
        entityId: company.id,
      },
    }),
  ]);

  revalidatePath("/admin/empresas");
  revalidatePublicJobs();
  redirect("/admin/empresas/aprovacao?rejeitada=1");
}

export async function approveJob(formData: FormData) {
  const session = await requireRole(["ADMIN"]);
  const jobId = formString(formData, "jobId");

  const approved = await prisma.$transaction(
    async (transaction) => {
      const job = await transaction.job.findFirst({
        where: {
          id: jobId,
          status: JobStatus.PENDING_APPROVAL,
          deletedAt: null,
          OR: [{ closesAt: null }, { closesAt: { gt: new Date() } }],
          company: {
            approvalStatus: CompanyApprovalStatus.APPROVED,
            deletedAt: null,
            user: { status: UserStatus.ACTIVE, deletedAt: null },
          },
        },
        select: { id: true },
      });

      if (!job) {
        return false;
      }

      await transaction.job.update({
        where: { id: job.id },
        data: {
          status: JobStatus.PUBLISHED,
          approvedAt: new Date(),
          approvedById: session.user.id,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: session.user.id,
          action: AuditAction.APPROVE,
          entity: "Job",
          entityId: job.id,
        },
      });

      return true;
    },
    { isolationLevel: "Serializable" },
  );

  if (!approved) {
    redirect("/admin/vagas/aprovacao?erro=vaga-invalida");
  }

  revalidatePath("/admin/vagas");
  revalidatePublicJobs();
  redirect("/admin/vagas/aprovacao?aprovada=1");
}

export async function blockJob(formData: FormData) {
  const session = await requireRole(["ADMIN"]);
  const jobId = formString(formData, "jobId");

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, status: true },
  });

  if (!job) {
    redirect("/admin/vagas/aprovacao?erro=vaga-nao-encontrada");
  }

  await prisma.$transaction([
    prisma.job.update({
      where: { id: job.id },
      data: { status: JobStatus.BLOCKED },
    }),
    prisma.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.BLOCK,
        entity: "Job",
        entityId: job.id,
        metadata: { previousStatus: job.status },
      },
    }),
  ]);

  revalidatePath("/admin/vagas");
  revalidatePublicJobs(job.id);
  redirect("/admin/vagas/aprovacao?bloqueada=1");
}

export async function suspendUser(formData: FormData) {
  const session = await requireRole(["ADMIN"]);
  const userId = formString(formData, "userId");

  if (!userId || userId === session.user.id) {
    redirect("/admin/usuarios?erro=auto-suspensao");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      companyProfile: { select: { id: true } },
    },
  });

  if (!target) {
    redirect("/admin/usuarios?erro=usuario-nao-encontrado");
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.user.update({
      where: { id: target.id },
      data: { status: UserStatus.SUSPENDED },
    });

    if (target.companyProfile) {
      await transaction.companyProfile.update({
        where: { id: target.companyProfile.id },
        data: { approvalStatus: CompanyApprovalStatus.SUSPENDED },
      });
      await transaction.job.updateMany({
        where: {
          companyId: target.companyProfile.id,
          status: { in: [JobStatus.PUBLISHED, JobStatus.PENDING_APPROVAL] },
        },
        data: { status: JobStatus.BLOCKED },
      });
    }

    await transaction.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.SUSPEND,
        entity: "User",
        entityId: target.id,
      },
    });
  });

  revalidatePath("/admin/usuarios");
  revalidatePublicJobs();
  redirect("/admin/usuarios?suspenso=1");
}

export async function createSkill(formData: FormData) {
  await requireRole(["ADMIN"]);
  const name = formString(formData, "name");

  if (name) {
    await prisma.skill.upsert({
      where: { slug: slugify(name) },
      update: { name },
      create: {
        name,
        slug: slugify(name),
      },
    });
  }

  revalidatePath("/admin/competencias");
  updateTag(CACHE_TAGS.skills);
  redirect("/admin/competencias?criada=1");
}

export async function createProfessionalArea(formData: FormData) {
  await requireRole(["ADMIN"]);
  const name = formString(formData, "name");

  if (name) {
    await prisma.professionalArea.upsert({
      where: { slug: slugify(name) },
      update: { name },
      create: {
        name,
        slug: slugify(name),
      },
    });
  }

  revalidatePath("/admin/categorias");
  updateTag(CACHE_TAGS.professionalAreas);
  revalidatePublicJobs();
  redirect("/admin/categorias?criada=1");
}

export async function deactivateOwnAccount() {
  const session = await requireRole(["STUDENT", "COMPANY"]);
  const deactivatedAt = new Date();

  await prisma.$transaction(async (transaction) => {
    await transaction.user.update({
      where: { id: session.user.id },
      data: {
        status: UserStatus.DEACTIVATED,
        deletedAt: deactivatedAt,
      },
    });

    if (session.user.role === "STUDENT") {
      await transaction.studentProfile.updateMany({
        where: { userId: session.user.id },
        data: {
          visibleToCompanies: false,
          deletedAt: deactivatedAt,
        },
      });
    } else {
      const company = await transaction.companyProfile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });

      if (company) {
        await transaction.companyProfile.update({
          where: { id: company.id },
          data: {
            approvalStatus: CompanyApprovalStatus.SUSPENDED,
            deletedAt: deactivatedAt,
          },
        });
        await transaction.job.updateMany({
          where: {
            companyId: company.id,
            status: { in: [JobStatus.PUBLISHED, JobStatus.PENDING_APPROVAL] },
          },
          data: { status: JobStatus.CLOSED },
        });
      }
    }

    await transaction.auditLog.create({
      data: {
        actorId: session.user.id,
        action: AuditAction.DELETE,
        entity: "User",
        entityId: session.user.id,
        metadata: { softDelete: true },
      },
    });
  });

  revalidatePublicJobs();
  redirect("/entrar?conta-desativada=1");
}

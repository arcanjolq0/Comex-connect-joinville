import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  ApplicationStatus,
  AuditAction,
  CompanyApprovalStatus,
  ConsentType,
  JobStatus,
  LanguageLevel,
  NotificationType,
  PrismaClient,
  UserRole,
  UserStatus,
  WorkMode,
} from "../src/generated/prisma/client";
import { POLICY_VERSION } from "../src/lib/policy";

const configuredConnectionString = process.env.DATABASE_URL;

if (!configuredConnectionString) {
  throw new Error("DATABASE_URL e obrigatoria para executar o seed.");
}

const connectionString: string = configuredConnectionString;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const areas = [
  "Importacao",
  "Exportacao",
  "Logistica internacional",
  "Despacho aduaneiro",
  "Compras internacionais",
  "Comercial internacional",
  "Cambio",
  "Inteligencia de mercado",
  "Classificacao fiscal",
  "Documentacao internacional",
  "Formacao de precos",
  "Atendimento ao cliente",
  "Administrativo",
];

const skills = [
  "Incoterms",
  "Siscomex",
  "Excel",
  "Power BI",
  "Ingles",
  "Espanhol",
  "Classificacao fiscal",
  "Documentacao de importacao",
  "Documentacao de exportacao",
  "Logistica internacional",
  "Formacao de preco de exportacao",
  "Pesquisa de mercado",
  "Negociacao internacional",
  "Pacote Office",
  "Sistemas ERP",
];

async function resetDemoData() {
  await prisma.interview.deleteMany();
  await prisma.applicationStatusHistory.deleteMany();
  await prisma.application.deleteMany();
  await prisma.savedCandidate.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.academicProject.deleteMany();
  await prisma.experience.deleteMany();
  await prisma.studentLanguage.deleteMany();
  await prisma.studentSkill.deleteMany();
  await prisma.studentInterest.deleteMany();
  await prisma.job.deleteMany();
  await prisma.companyProfile.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.consent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.language.deleteMany();
  await prisma.professionalArea.deleteMany();
}

async function main() {
  const databaseUrl = new URL(connectionString);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");
  const safeHosts = new Set(["localhost", "127.0.0.1", "::1"]);

  if (
    process.env.ALLOW_DESTRUCTIVE_SEED !== "true" ||
    process.env.NODE_ENV === "production" ||
    !safeHosts.has(databaseUrl.hostname) ||
    !/^(comex_connect_joinville|.+_(dev|test))$/.test(databaseName)
  ) {
    throw new Error(
      "Seed destrutivo bloqueado. Use um PostgreSQL local de desenvolvimento e defina ALLOW_DESTRUCTIVE_SEED=true explicitamente.",
    );
  }

  await resetDemoData();

  const demoPassword = process.env.DEMO_PASSWORD ?? "Demo@1234";

  if (demoPassword.length < 8) {
    throw new Error("DEMO_PASSWORD deve ter pelo menos 8 caracteres.");
  }

  const passwordHash = await hash(demoPassword, 12);

  const [admin, studentUser, companyUser, pendingCompanyUser] =
    await prisma.$transaction([
      prisma.user.create({
        data: {
          name: "Administrador Comex Connect",
          email: "admin@comexconnect.local",
          passwordHash,
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
        },
      }),
      prisma.user.create({
        data: {
          name: "Marina Fernandes",
          email: "aluno@comexconnect.local",
          passwordHash,
          role: UserRole.STUDENT,
          status: UserStatus.ACTIVE,
        },
      }),
      prisma.user.create({
        data: {
          name: "Rafael Costa",
          email: "empresa@comexconnect.local",
          passwordHash,
          role: UserRole.COMPANY,
          status: UserStatus.ACTIVE,
        },
      }),
      prisma.user.create({
        data: {
          name: "Empresa em Analise",
          email: "empresa-pendente@comexconnect.local",
          passwordHash,
          role: UserRole.COMPANY,
          status: UserStatus.PENDING,
        },
      }),
    ]);

  const createdAreas = await Promise.all(
    areas.map((name) =>
      prisma.professionalArea.create({
        data: { name, slug: slugify(name) },
      }),
    ),
  );

  const createdSkills = await Promise.all(
    skills.map((name) =>
      prisma.skill.create({
        data: { name, slug: slugify(name) },
      }),
    ),
  );

  const [portuguese, english, spanish] = await Promise.all(
    ["Portugues", "Ingles", "Espanhol"].map((name) =>
      prisma.language.create({
        data: { name, slug: slugify(name) },
      }),
    ),
  );

  const student = await prisma.studentProfile.create({
    data: {
      userId: studentUser.id,
      city: "Joinville",
      semester: 5,
      availability: "Manhas e tardes, 30 horas semanais",
      workMode: WorkMode.HYBRID,
      summary:
        "Aluna de Comercio Exterior com interesse em logistica internacional, documentacao e inteligencia de mercado.",
      phone: "(47) 99999-0101",
      linkedinUrl: "https://www.linkedin.com",
      visibleToCompanies: true,
      interests: {
        create: createdAreas.slice(0, 4).map((area) => ({
          areaId: area.id,
        })),
      },
      skills: {
        create: createdSkills.slice(0, 6).map((skill, index) => ({
          skillId: skill.id,
          level: index < 2 ? "Intermediario" : "Basico",
        })),
      },
      languages: {
        create: [
          { languageId: portuguese.id, level: LanguageLevel.NATIVE },
          { languageId: english.id, level: LanguageLevel.ADVANCED },
          { languageId: spanish.id, level: LanguageLevel.INTERMEDIATE },
        ],
      },
      experiences: {
        create: [
          {
            companyName: "Trading Demo Sul",
            roleTitle: "Assistente administrativo",
            description:
              "Apoio em conferencias de documentos, follow-up com fornecedores e organizacao de planilhas.",
            startDate: new Date("2025-02-01"),
            current: true,
          },
        ],
      },
      projects: {
        create: [
          {
            title: "Plano de exportacao para pequeno produtor",
            description:
              "Projeto academico com pesquisa de mercado, classificacao fiscal e simulacao de preco de exportacao.",
            role: "Analise documental e precificacao",
          },
        ],
      },
      certificates: {
        create: [
          {
            name: "Excel aplicado a Comercio Exterior",
            issuer: "Univille",
            issuedAt: new Date("2025-10-15"),
          },
        ],
      },
    },
  });

  const company = await prisma.companyProfile.create({
    data: {
      userId: companyUser.id,
      legalName: "Porto Norte Operacoes Internacionais LTDA",
      tradeName: "Porto Norte",
      cnpj: "11222333000181",
      address: "Rua das Industrias, 100",
      city: "Joinville",
      state: "SC",
      site: "https://example.com",
      description:
        "Empresa de operacoes internacionais focada em importacao, exportacao e suporte logistico para industrias da regiao.",
      approvalStatus: CompanyApprovalStatus.APPROVED,
      approvedAt: new Date(),
      approvedById: admin.id,
    },
  });

  await prisma.companyProfile.create({
    data: {
      userId: pendingCompanyUser.id,
      legalName: "Global Sul Comercio Internacional LTDA",
      tradeName: "Global Sul",
      cnpj: "45723174000110",
      city: "Joinville",
      state: "SC",
      description: "Empresa aguardando validacao cadastral pelo administrador.",
      approvalStatus: CompanyApprovalStatus.PENDING,
    },
  });

  const importArea = createdAreas.find((area) => area.slug === "importacao");
  const logisticsArea = createdAreas.find(
    (area) => area.slug === "logistica-internacional",
  );

  const [publishedJob, secondJob, pendingJob] = await prisma.$transaction([
    prisma.job.create({
      data: {
        companyId: company.id,
        areaId: importArea?.id,
        title: "Estagio em Importacao",
        slug: "estagio-em-importacao",
        description:
          "Apoio ao time de importacao em follow-up de pedidos, conferencia documental e comunicacao com despachantes.",
        requirements:
          "Cursando Comercio Exterior a partir do 3o semestre, Excel intermediario e ingles para leitura.",
        responsibilities:
          "Atualizar planilhas, organizar documentos e acompanhar prazos de embarque.",
        benefits: "Bolsa auxilio, vale transporte e trilha de desenvolvimento.",
        location: "Joinville, SC",
        workload: "30 horas semanais",
        salaryRange: "R$ 1.400 a R$ 1.700",
        workMode: WorkMode.HYBRID,
        status: JobStatus.PUBLISHED,
        approvedAt: new Date(),
        approvedById: admin.id,
      },
    }),
    prisma.job.create({
      data: {
        companyId: company.id,
        areaId: logisticsArea?.id,
        title: "Assistente Junior de Logistica Internacional",
        slug: "assistente-junior-logistica-internacional",
        description:
          "Vaga inicial para acompanhamento de embarques internacionais, cotacoes e relacionamento com agentes de carga.",
        requirements:
          "Conhecimento basico de Incoterms, boa comunicacao e disponibilidade para modelo presencial.",
        responsibilities:
          "Acompanhar processos, atualizar clientes internos e apoiar a conferencia de custos logisticos.",
        location: "Joinville, SC",
        workload: "44 horas semanais",
        salaryRange: "A combinar",
        workMode: WorkMode.ONSITE,
        status: JobStatus.PUBLISHED,
        approvedAt: new Date(),
        approvedById: admin.id,
      },
    }),
    prisma.job.create({
      data: {
        companyId: company.id,
        title: "Estagio em Inteligencia de Mercado",
        slug: "estagio-em-inteligencia-de-mercado",
        description:
          "Levantamento de dados, analise de mercados-alvo e organizacao de relatorios comerciais.",
        requirements: "Excel, Power BI desejavel e interesse em pesquisa.",
        location: "Remoto",
        workload: "20 horas semanais",
        workMode: WorkMode.REMOTE,
        status: JobStatus.PENDING_APPROVAL,
      },
    }),
  ]);

  const application = await prisma.application.create({
    data: {
      jobId: publishedJob.id,
      studentId: student.id,
      coverLetter:
        "Tenho interesse em apoiar a area de importacao e acredito que minha experiencia com documentos e planilhas se conecta bem com a vaga.",
      status: ApplicationStatus.IN_REVIEW,
    },
  });

  await prisma.applicationStatusHistory.createMany({
    data: [
      {
        applicationId: application.id,
        toStatus: ApplicationStatus.SENT,
        changedById: studentUser.id,
        note: "Candidatura enviada pelo aluno.",
      },
      {
        applicationId: application.id,
        fromStatus: ApplicationStatus.SENT,
        toStatus: ApplicationStatus.IN_REVIEW,
        changedById: companyUser.id,
        note: "Empresa iniciou a analise do perfil.",
      },
    ],
  });

  await prisma.savedCandidate.create({
    data: {
      companyId: company.id,
      studentId: student.id,
      note: "Perfil alinhado para futuras vagas de documentacao.",
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: studentUser.id,
        title: "Candidatura em analise",
        body: `Sua candidatura para ${publishedJob.title} esta em analise.`,
        type: NotificationType.APPLICATION,
      },
      {
        userId: companyUser.id,
        title: "Nova vaga aprovada",
        body: `${secondJob.title} esta visivel para alunos aprovados.`,
        type: NotificationType.JOB,
      },
      {
        userId: admin.id,
        title: "Vaga aguardando aprovacao",
        body: `${pendingJob.title} precisa de revisao administrativa.`,
        type: NotificationType.ADMIN,
      },
    ],
  });

  await prisma.consent.createMany({
    data: [
      {
        userId: studentUser.id,
        type: ConsentType.TERMS,
        granted: true,
      },
      {
        userId: studentUser.id,
        type: ConsentType.PRIVACY,
        granted: true,
      },
      {
        userId: studentUser.id,
        type: ConsentType.DATA_SHARING,
        granted: true,
        policyVersion: POLICY_VERSION,
      },
      {
        userId: studentUser.id,
        type: ConsentType.TALENT_BANK,
        granted: true,
        policyVersion: POLICY_VERSION,
      },
      {
        userId: companyUser.id,
        type: ConsentType.TERMS,
        granted: true,
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      {
        actorId: admin.id,
        action: AuditAction.APPROVE,
        entity: "CompanyProfile",
        entityId: company.id,
      },
      {
        actorId: admin.id,
        action: AuditAction.APPROVE,
        entity: "Job",
        entityId: publishedJob.id,
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

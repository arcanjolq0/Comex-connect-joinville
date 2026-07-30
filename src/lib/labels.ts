import type {
  ApplicationStatus,
  CompanyApprovalStatus,
  JobStatus,
  UserRole,
  UserStatus,
  WorkMode,
} from "@/generated/prisma/client";

export const roleLabels: Record<UserRole, string> = {
  STUDENT: "Aluno",
  COMPANY: "Empresa",
  ADMIN: "Administrador",
};

export const userStatusLabels: Record<UserStatus, string> = {
  PENDING: "Pendente",
  ACTIVE: "Ativo",
  SUSPENDED: "Suspenso",
  DEACTIVATED: "Desativado",
};

export const workModeLabels: Record<WorkMode, string> = {
  ONSITE: "Presencial",
  HYBRID: "Hibrido",
  REMOTE: "Remoto",
  FLEXIBLE: "Flexivel",
};

export const companyStatusLabels: Record<CompanyApprovalStatus, string> = {
  PENDING: "Pendente",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
  SUSPENDED: "Suspensa",
};

export const jobStatusLabels: Record<JobStatus, string> = {
  DRAFT: "Rascunho",
  PENDING_APPROVAL: "Aguardando aprovacao",
  PUBLISHED: "Publicada",
  CLOSED: "Encerrada",
  BLOCKED: "Bloqueada",
  REJECTED: "Rejeitada",
};

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  SENT: "Enviada",
  IN_REVIEW: "Em analise",
  SHORTLISTED: "Pre-selecionada",
  INTERVIEW: "Entrevista",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
  CANCELLED_BY_STUDENT: "Cancelada pelo aluno",
};

export const dashboardLinks = {
  STUDENT: [
    ["Dashboard", "/aluno"],
    ["Meu perfil", "/aluno/perfil"],
    ["Meu curriculo", "/aluno/curriculo"],
    ["Competencias", "/aluno/competencias"],
    ["Experiencias", "/aluno/experiencias"],
    ["Projetos", "/aluno/projetos"],
    ["Certificados", "/aluno/certificados"],
    ["Buscar vagas", "/aluno/vagas"],
    ["Minhas candidaturas", "/aluno/candidaturas"],
    ["Configuracoes", "/aluno/configuracoes"],
  ],
  COMPANY: [
    ["Dashboard", "/empresa"],
    ["Perfil da empresa", "/empresa/perfil"],
    ["Minhas vagas", "/empresa/vagas"],
    ["Criar vaga", "/empresa/vagas/nova"],
    ["Candidatos", "/empresa/candidatos"],
    ["Banco de talentos", "/empresa/talentos"],
    ["Candidatos salvos", "/empresa/salvos"],
    ["Configuracoes", "/empresa/configuracoes"],
  ],
  ADMIN: [
    ["Dashboard", "/admin"],
    ["Usuarios", "/admin/usuarios"],
    ["Alunos", "/admin/alunos"],
    ["Empresas", "/admin/empresas"],
    ["Aprovacao de empresas", "/admin/empresas/aprovacao"],
    ["Vagas", "/admin/vagas"],
    ["Aprovacao de vagas", "/admin/vagas/aprovacao"],
    ["Competencias", "/admin/competencias"],
    ["Categorias", "/admin/categorias"],
    ["Relatorios", "/admin/relatorios"],
    ["Configuracoes", "/admin/configuracoes"],
  ],
} as const;

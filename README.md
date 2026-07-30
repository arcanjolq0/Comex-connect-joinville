# Comex Connect Joinville

MVP para conectar alunos de Comercio Exterior da Univille a empresas de Joinville e regiao. A primeira entrega prioriza autenticacao real, perfis por tipo de usuario, vagas, candidaturas, aprovacao administrativa e uma base de dados preparada para evolucao.

## Arquitetura

- **Next.js App Router** com TypeScript e Tailwind CSS.
- **Server Components** para leituras internas e **Server Actions/Route Handlers** para mutacoes e autenticacao.
- **Auth.js/NextAuth** com provider de credenciais e senhas protegidas com bcrypt.
- **Prisma ORM** com PostgreSQL, enums, relacionamentos, exclusao logica onde faz sentido e seed de demonstracao.
- **Controle de acesso por perfil** em layouts e helpers de sessao.
- **Preparacao para VPS** com `output: "standalone"` no Next.js e `compose.yml` para PostgreSQL local.

## Principais regras implementadas

- Aluno nao pode candidatar-se duas vezes a mesma vaga.
- Vaga encerrada, bloqueada, rejeitada ou pendente nao recebe candidatura.
- Apenas empresa aprovada deve criar vagas publicaveis.
- Empresas acessam apenas suas proprias vagas e candidatos.
- Alunos editam apenas o proprio perfil.
- Admin pode aprovar empresas e vagas, suspender usuarios e visualizar indicadores.
- Perfil de aluno pode ficar oculto para empresas.
- Historico de status de candidatura fica registrado.

## Requisitos

- Node.js 20+.
- PostgreSQL local ou via Docker.
- npm.

## Configuracao local

1. Copie as variaveis de ambiente:

```bash
cp .env.example .env
```

2. Opcionalmente suba o PostgreSQL com Docker:

```bash
docker compose up -d db
```

3. Instale dependencias e prepare o banco:

```bash
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

O seed apaga os dados do banco e existe apenas para a demonstracao local. Para
executa-lo, confirme explicitamente a operacao:

```powershell
$env:ALLOW_DESTRUCTIVE_SEED="true"
npm run prisma:seed
```

O comando recusa ambientes de producao, hosts remotos e nomes de banco que nao
sejam de desenvolvimento/teste.

4. Acesse:

```text
http://localhost:3000
```

## Usuarios de demonstracao

Todos usam a senha:

```text
Demo@1234
```

| Perfil | E-mail |
| --- | --- |
| Aluno | aluno@comexconnect.local |
| Empresa aprovada | empresa@comexconnect.local |
| Empresa pendente | empresa-pendente@comexconnect.local |
| Administrador | admin@comexconnect.local |

## Estrutura principal

- `src/app/(public)`: paginas publicas.
- `src/app/(dashboard)/aluno`: area do aluno.
- `src/app/(dashboard)/empresa`: area da empresa.
- `src/app/(dashboard)/admin`: area administrativa.
- `src/components`: componentes de layout e formularios.
- `src/lib`: autenticacao, Prisma, validacoes, consultas e acoes.
- `prisma/schema.prisma`: modelo inicial do banco.
- `prisma/seed.ts`: dados iniciais para testes.

## Verificacao de qualidade

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

O workflow em `.github/workflows/ci.yml` executa essas verificacoes em cada
push e pull request usando um PostgreSQL descartavel.

## Cuidados de producao

- Gere `NEXTAUTH_SECRET` com pelo menos 32 caracteres aleatorios; o aplicativo
  rejeita placeholders conhecidos em requisicoes de autenticacao em producao.
- Aplique o schema com `npx prisma migrate deploy`. Em um banco existente sem
  historico de migracoes, faca o baseline antes do primeiro deploy.
- Nao execute o seed de demonstracao em producao.
- Mantenha o PostgreSQL fora da internet. O `compose.yml` publica a porta apenas
  em `127.0.0.1` e deve ser tratado como configuracao local.
- Deixe `TRUST_PROXY=false` quando o Next.js estiver exposto diretamente. Ative
  apenas atras de um proxy confiavel que remova e regrave `X-Forwarded-For` e
  `X-Real-IP`; isso e necessario para limites por endereco corretos.
- Imponha limite de corpo, TLS e protecao contra abuso tambem no proxy. Para
  operacao publica, adicione verificacao de e-mail e recuperacao de senha.

## Proximas evolucoes recomendadas

- Exportacao do curriculo em PDF.
- Recuperacao de senha e verificacao de e-mail antes da ativacao da conta.
- Upload controlado de documentos.
- Painel de denuncias.
- Testes de integracao das Server Actions e fluxos ponta a ponta.
- Cache compartilhado e observabilidade para ambiente com multiplas instancias.

## Deploy na Vercel

Uma versão específica do guia está em [`VERCEL_DEPLOY.md`](./VERCEL_DEPLOY.md).
O deploy usa `npm run vercel-build`, que gera o Prisma Client, aplica as
migrações e compila o Next.js. Nunca envie o arquivo `.env` local.

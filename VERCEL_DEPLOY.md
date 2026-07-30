# Publicar o Comex Connect Joinville na Vercel

Esta versão foi preparada para Next.js 16 + Prisma 7 + PostgreSQL na Vercel.
O arquivo `.env` local não faz parte do pacote.

## 1. Banco PostgreSQL

No projeto da Vercel, abra **Storage / Marketplace** e conecte um PostgreSQL
com pool de conexões, como Prisma Postgres ou Neon. A integração deve criar a
variável `DATABASE_URL` nos ambientes usados pelo projeto.

Não use a URL local `localhost:5432` da versão para Windows.

## 2. Variáveis de ambiente

Em **Settings > Environment Variables**, configure:

- `DATABASE_URL`: criada pela integração do banco.
- `NEXTAUTH_SECRET`: segredo aleatório forte, com pelo menos 32 caracteres.
- `TRUST_PROXY`: `true`.
- `NEXTAUTH_URL`: URL pública canônica, por exemplo
  `https://comex-connect-joinville.vercel.app`. Ela pode ser adicionada após o
  primeiro deploy e deve ser atualizada quando um domínio próprio for conectado.

Para gerar um segredo no Windows com Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Use variáveis separadas para Preview e Production quando os ambientes usarem
bancos diferentes.

## 3. Deploy

A Vercel executará automaticamente:

```bash
npm run vercel-build
```

Esse comando gera o Prisma Client, aplica as migrações existentes com
`prisma migrate deploy` e compila o Next.js.

O projeto pode ser importado de um repositório GitHub ou enviado pela Vercel CLI.

## 4. Criar o primeiro administrador

O seed de demonstração é propositalmente bloqueado em produção. Após o primeiro
deploy, crie um administrador sem apagar dados.

Na pasta local do projeto, instale e vincule a Vercel CLI:

```powershell
npm install
npx vercel link
```

Defina temporariamente os dados do administrador e execute o bootstrap usando a
`DATABASE_URL` de produção da Vercel:

```powershell
$env:ADMIN_NAME="Administrador Comex Connect"
$env:ADMIN_EMAIL="seu-email@dominio.com"
$env:ADMIN_PASSWORD="uma-senha-forte-com-12-ou-mais-caracteres"
npx vercel env run -e production -- npm run prisma:generate
npx vercel env run -e production -- npm run prisma:bootstrap-admin
Remove-Item Env:ADMIN_PASSWORD
```

O comando pode ser executado novamente para redefinir o nome ou a senha do mesmo
e-mail. Ele não remove outros registros.

## 5. Conferência depois do deploy

- Abra `/` e `/vagas`.
- Crie uma conta de aluno.
- Entre com o administrador criado.
- Cadastre uma empresa e confirme se a aprovação aparece no painel.
- Verifique os logs de Functions na Vercel se uma página retornar erro 500.

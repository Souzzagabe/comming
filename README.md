This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Formulário de contato (Turnstile + Resend)

O formulário envia a mensagem para `POST /api/contact`, que confere a verificação antispam e manda o e-mail pelo Resend.

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: chave pública do widget Turnstile (Cloudflare). Domínios do widget: `souzzagabe.com.br`, `www.souzzagabe.com.br` e `localhost`.
- `TURNSTILE_SECRET_KEY`: chave secreta do widget. Fica só no servidor; nunca com prefixo `NEXT_PUBLIC_`.
- `RESEND_API_KEY`: chave do Resend usada para enviar a mensagem.

O servidor confere `success`, o `hostname` e a ação `contact` devolvidos pelo Cloudflare, limita 5 envios a cada 10 minutos por IP e recusa envios de outro domínio. Sem `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, o formulário mostra uma caixa "não sou um robô" (proteção fraca, só para dev). O campo escondido (honeypot) continua ativo.

Em dev dá para usar as chaves de teste do Cloudflare (site `1x00000000000000000000AA`, secreta `1x0000000000000000000000000000000AA`); o servidor só as aceita fora de produção.

## Painel admin e observabilidade

O painel fica em `/admin` (login com usuário e senha) e mostra Web Vitals reais, funil de contato, tráfego,
erros de JavaScript, alertas e a saúde do servidor. O botão "Entrar" do cabeçalho leva a `/admin`, que
redireciona para `/admin/login` quando não há sessão.

**Login (obrigatório para ativar).** Defina no ambiente do servidor (`.env.local` em dev, variáveis da Vercel em produção):

- `ADMIN_USER`: usuário.
- `ADMIN_PASSWORD`: senha, no mínimo 12 caracteres.
- `ADMIN_SESSION_SECRET`: segredo da sessão, no mínimo 32 caracteres.

Para gerar os três de uma vez: `npm run admin:credenciais` (só imprime). Sem os três, o login fica desativado.
Trocar a senha ou o segredo encerra todas as sessões. Em produção o cookie é `Secure` (precisa de HTTPS).

**Armazenamento.** O site deixou de usar `output: "export"`: o login e as rotas `/api` rodam no servidor.

- Com `DATABASE_URL` (ou `POSTGRES_URL`) definido, as medições e o limite de requisições ficam no **Postgres da Neon** (plano grátis, criado pelo Marketplace da Vercel). As tabelas `obs_events`, `obs_days` e `rate_limits` são criadas sozinhas no primeiro uso.
- Sem banco, cai para arquivos JSONL em `.data/observability` (ou `OBS_DATA_DIR`) e limite em memória. Serve para dev; na Vercel o disco não persiste.

Variáveis opcionais: `OBS_RETENTION_DAYS` (padrão 65), `OBS_MAX_DAY_BYTES` (padrão 2 MB por dia com banco,
4 MB com arquivos) e `OBS_HASH_SALT`.

**O que é coletado.** Só depois de o visitante clicar em "Aceitar" no aviso de cookies: página vista, origem
(só o domínio), Web Vitals, erros de JavaScript (sem URLs com query nem e-mails), seções vistas, início do
formulário, envio pelo formulário ou clique no WhatsApp, troca de idioma e sinais do site (WebGL2, movimento
reduzido, tempo do loader). Não há nome, e-mail, texto de mensagem nem IP gravado: o visitante é um hash diário
irreversível. A política de cookies (`locales/*.json`) descreve isso: revise o texto se mudar a coleta.

**Rotas.**

- `POST /api/contact`: formulário de contato (Turnstile + Resend).
- `POST /api/telemetry`: recebe as medições (pública, validada, com limite de requisições).
- `GET /api/health`: para UptimeRobot/Better Stack.
- `GET /api/admin/metrics?range=24h|7d|30d`: os dados do painel em JSON (exige login).
- `POST /api/admin/login`: pelo formulário, grava um JWT em cookie HttpOnly; com `Content-Type: application/json` e `{"user","password"}`, devolve `{"access_token","token_type":"Bearer","expires_in"}`.
- `POST /api/admin/logout`.

A sessão é um JWT (HS256, validade de 8 horas). As rotas `/api/admin/*` aceitam o cookie ou `Authorization: Bearer <jwt>`.

## Case GSEC

A seção `#case` (`app/components/CaseGsec.tsx`) mostra o vídeo de demonstração real da GSEC em
`public/cases/gsec-demo.mp4` (720×1280, H.264, sem áudio, 1,3 MB) com o pôster `gsec-demo-poster.webp`.
O vídeo só toca quando aparece na tela e não toca sozinho com `prefers-reduced-motion`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

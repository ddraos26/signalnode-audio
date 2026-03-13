# SignalNode Audio Professional Audio Systems

Loja online para sistemas de áudio profissional, com design clean, painel admin e integração com Infinity Pay.

## 🚀 Site Online

Acesse o site em desenvolvimento: [http://localhost:3000](http://localhost:3000)

## Tecnologias

- Next.js 16
- TypeScript
- Tailwind CSS
- Prisma + Neon Postgres
- Infinity Pay para pagamentos

## Instalação

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure o banco de dados:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

3. Configure as variáveis de ambiente no `.env`:
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `INFINITEPAY_HANDLE`
   - `INFINITEPAY_WEBHOOK_URL`
   - `INFINITEPAY_REDIRECT_URL`
   - `INFINITEPAY_WEBHOOK_SECRET`

4. Execute o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## 🚀 Deploy

### GitHub
1. Crie um novo repositório no GitHub
2. Execute os comandos:
   ```bash
   git remote add origin https://github.com/SEU_USERNAME/signalnode-audio.git
   git push -u origin main
   ```

### Vercel
1. Acesse [vercel.com](https://vercel.com)
2. Clique em "New Project"
3. Importe o repositório do GitHub
4. Configure as variáveis de ambiente:
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `INFINITEPAY_HANDLE`
   - `INFINITEPAY_WEBHOOK_URL`
   - `INFINITEPAY_REDIRECT_URL`
   - `INFINITEPAY_WEBHOOK_SECRET`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY`
   - `FIREBASE_CLIENT_EMAIL`
   - `RESEND_API_KEY`
   - `WHATSAPP_CLOUD_TOKEN`
   - `WHATSAPP_CLOUD_PHONE_NUMBER_ID`
   - `ERROR_NOTIFY_WEBHOOK_URL`

5. Deploy automático será feito

## Estrutura

- `app/(site)/`: Páginas públicas
- `app/admin/`: Painel administrativo
- `app/api/`: Rotas da API
- `lib/`: Utilitários
- `prisma/`: Schema do banco de dados

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

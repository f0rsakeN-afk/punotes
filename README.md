# 📚 PU Notes

PU Notes is a clean, fast, and organized platform where students can access faculty wise and semester wise notes.  
The goal is to provide a simple, secure, and reliable study resource fully free for students.

All content is uploaded and verified by a single admin, so updates happen gradually thanks for your patience!

---

## 🚀 Features

- 🔐 **Login Required** – Only used to keep track of authentic users. No personal data is ever shared or misused.
- 📂 **All Notes in One Place** – Organized by faculty & semester.
- ⚡ **Minimal & Fast UI** – Built using Next.js, shadcn/ui, and Radix UI.
- 🆓 **Completely Free** – No fees, no hidden limits.
- ☁️ **Highly Reliable Hosting** – Fast and accessible anytime.
- 📥 **Admin-Verified Uploads** – Ensures accuracy and quality of notes.
- 🔄 **More Coming Soon** – Past papers, model sets, reference books, and more.

---

## 🛠️ Tech Stack

- **Next.js 16**
- **React 19**
- **Tailwind CSS v4**
- **shadcn/ui & Radix UI**
- **Prisma ORM**
- **PostgreSQL**
- **TanStack React Query**
- **Zod**
- **Axios**
- **TypeScript**
- **Bun** (package manager)

---

## 📦 Installation

Requirements: **Bun 1.5.0** (pinned in `package.json`), PostgreSQL, and Redis.

Clone the project:

```bash
git clone https://github.com/f0rsakeN-afk/punotes.git
cd punotes
```

Install dependencies:

```bash
bun install
```

---

## 🗄️ Environment Variables Setup

Copy `example.env` to `.env` and fill in the values:

```bash
cp example.env .env
```

Required:

```env
DATABASE_URL=
REDIS_URL=
NEXT_PUBLIC_STACK_PROJECT_ID=
NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY=
STACK_SECRET_SERVER_KEY=
```

Optional (features degrade gracefully or are feature-gated): `IMAGEKIT_*`, `GITHUB_*`, `REVALIDATE_SECRET`, `CRON_SECRET`, `ANALYTICS_SALT`, `BACKEND_URL`. See `example.env` for the full list with comments.

Make sure PostgreSQL and Redis are running and accessible.

---

## 🧩 Prisma Setup

Generate Prisma client:

```bash
bunx prisma generate
```

Apply database migrations:

```bash
bunx prisma migrate deploy
```

(Optional) Open Prisma Studio:

```bash
bunx prisma studio
```

### Syncing users from Stack Auth

Stack Auth is the source of truth for sign-ups; the site's user counts read the Postgres `User` table. New accounts are synced on their first authenticated `/api/me` request, and existing Stack Auth accounts can be backfilled idempotently:

```bash
bun --env-file=.env.local scripts/sync-stack-users.ts --dry-run
bun --env-file=.env.local scripts/sync-stack-users.ts
```

### Data retention cleanup

Usage events older than 90 days and fulfilled/declined resource requests older than 180 days are pruned by a daily Vercel Cron job (`vercel.json` → `/api/cron/retention`, authenticated with `CRON_SECRET`). Open requests are never auto-deleted. Self-hosted deployments can run the same cleanup manually or from a system cron:

```bash
bun --env-file=.env.local scripts/prune-retention.ts --dry-run
bun --env-file=.env.local scripts/prune-retention.ts
```

---

## ▶️ Running the App

Development:

```bash
bun run dev
```

Production build:

```bash
bun run build
bun run start
```

---

## 🐳 Docker

The image is a multi-stage build using Bun for dependency installation and Next.js `standalone` output for a minimal production runtime (non-root user, no source or dev dependencies, built-in healthcheck).

### With Docker Compose (recommended)

1. Create `.env` in the project root (see [Environment Variables Setup](#️-environment-variables-setup)). Compose uses it both for runtime configuration and as a BuildKit secret during the build.
2. Build and start:

```bash
docker compose up --build -d
```

Compose starts two services:

- `migrate` – one-shot `prisma migrate deploy`; the app waits for it to finish successfully.
- `app` – the production Next.js server, exposed on `http://localhost:3000` (override with `APP_PORT=8080 docker compose up`).

Useful commands:

```bash
docker compose logs -f app     # follow app logs
docker compose ps              # health status
docker compose down            # stop and remove containers
```

### Build and run the image directly

Next.js needs environment variables at build time for static generation (database/Redis) and to inline `NEXT_PUBLIC_*` values. Pass `.env` as a BuildKit secret so secrets never end up in image layers or build history:

```bash
docker build --secret id=env,src=.env -t punotes .
docker run --env-file .env -e NODE_ENV=production -p 3000:3000 punotes
```

Notes:

- The build context excludes all `.env*` files via `.dockerignore`.
- `NODE_ENV=production` is enforced inside the image regardless of the value in `.env`.
- Run migrations with the `migrate` target (or `bunx prisma migrate deploy`): `docker build --target migrate -t punotes-migrate .`

---

## 🤝 Contributing

Contributions are welcome! 🎉

You can:

- Report bugs  
- Suggest features  
- Improve UI/UX  
- Send PRs  
- Improve docs  

---

## 🐞 Found a Bug?

Open an issue here:

👉 https://github.com/f0rsakeN-afk/punotes/issues

When reporting a bug, please include:

- Steps to reproduce  
- Expected behavior  
- Screenshots (if any)  
- System info  

---

## ⭐ Support the Project

If PU Notes helped you:

- ⭐ Star the repository  
- 🍴 Fork the repo  
- 🔁 Share with friends  

Your support motivates further development!

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 💬 Feedback

Have ideas to improve the platform?  
Open an issue or contribute directly. Community feedback is always appreciated.

---

Built with ❤️ to help students learn better.

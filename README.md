# CareerPilot AI

CareerPilot AI is a job-search workspace for candidates and career coaches. This repository is being built as an independent implementation guided by the publicly documented scope of [guvvalakarthik/careerpilot-ai](https://github.com/guvvalakarthik/careerpilot-ai).

The implementation plan and current work are tracked in [GitHub issues](https://github.com/Gokamala23/Career-Pilot-AI/issues). Current work includes the responsive workspace shell, PostgreSQL/Prisma foundation, credentials authentication, candidate onboarding, workspace membership controls, persisted job opportunity capture, and the first job intelligence endpoints.

## Development setup

Requirements: Node.js 20+, npm, and Docker Desktop.

```powershell
npm install
Copy-Item .env.example .env
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. The demo seed provisions a candidate profile, a sample workspace, six sample applications, one contact, an interview, and a task. Local demo credentials: `demo@careerpilot.dev / demo1234`.

Gemini job extraction, resume matching, and the workspace assistant require `GOOGLE_GENERATIVE_AI_API_KEY` (and optionally `GEMINI_MODEL`). Job fit scoring falls back to deterministic skill overlap when Gemini is not configured or returns invalid output; resume matching and assistant chat return clear service errors when model configuration is missing. Production AI endpoints also require Upstash REST credentials for rate limiting. The document vault requires Cloudflare R2 credentials; see [document vault setup](docs/DOCUMENT_VAULT.md), [resume matching](docs/RESUME_MATCHING.md), and [workspace assistant](docs/WORKSPACE_ASSISTANT.md). R2 behavior needs credential-backed integration verification.

Workspace funnel and operational metrics are documented in [analytics definitions](docs/ANALYTICS.md). They use workspace-authorized records, decision history, and bounded AI/RAG operational data.

In-app reminder notifications require `CRON_SECRET` for the protected daily Vercel cron. See [notification operations](docs/NOTIFICATIONS.md) for deduplication behavior and schedule.

Local Prisma scripts accept only loopback PostgreSQL hosts. They prefer `LOCAL_DATABASE_URL`, then `DATABASE_URL`, then the Docker Compose default (`localhost:5434`). Do not use these scripts with production credentials.

See [database migration safety](docs/DATABASE_MIGRATIONS.md) for the production release and rollback workflow.

## Reference scope

The intended feature set is documented in [the source repository](https://github.com/guvvalakarthik/careerpilot-ai). This implementation is independent and tracks its own behavior through the linked issues. Features that need Gemini, R2, Resend, Upstash, Inngest, or Sentry require their own service credentials. The source's known limitations remain outside parity scope: URL scraping, saved assistant chats/citations, PostgreSQL RLS, and a complete mounted dark theme.

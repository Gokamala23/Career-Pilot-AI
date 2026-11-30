# Database migrations

## Local development

The local database uses PostgreSQL 16 with pgvector in Docker Compose. The container port is bound to `127.0.0.1:5434`; the default database is `careerpilot`.

```powershell
npm run db:up
npm run db:migrate
npm run db:status:local
npm run db:drift:local
npm run db:seed
```

The `db:*:local` wrappers select `LOCAL_DATABASE_URL`, then `DATABASE_URL`, then the documented loopback default. They reject non-PostgreSQL URLs and hosts outside `localhost`, `127.0.0.0/8`, and `::1` before Prisma starts. Keep the guard in place; do not pass production credentials to local migration commands.

Use `npm run db:migrate` while developing to create and apply a migration. Commit the generated SQL in `prisma/migrations/` with the schema change. Use `npm run db:deploy:local` to apply committed migrations to the local database without creating new migrations. Review schema drift before opening a release PR.

## Production release path

Production migrations are not run from a developer's workstation and are not automatically deployed by this repository.

1. Review the schema and generated migration SQL with the code change.
2. Verify the migration on a fresh local database and on a copy of a representative staging database.
3. Confirm a recent database backup and a tested restore procedure before a production change.
4. Obtain the database change approval required by the deployment environment.
5. Run `prisma migrate deploy` from the protected deployment job or an approved operator environment that injects the production `DATABASE_URL` as a secret. Never put the URL in a command, log, issue, or local `.env` file.
6. Verify migration history and application readiness after deployment; use the documented rollback/restore plan if readiness fails.

The local wrapper intentionally refuses production hosts. A production workflow that invokes Prisma directly must be separately protected by environment approval, secret access controls, and deployment review. Do not add a local flag that bypasses the loopback check.

## pgvector extension

The initial migration enables the `vector` extension before creating the 768-dimensional `KnowledgeChunk.embedding` column. The Docker image provides pgvector for local work. Production PostgreSQL must have a compatible pgvector extension installed before migration deployment.

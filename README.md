# NAS Transfer Hub

NAS Transfer Hub is a secure file-transfer and client workspace app for design teams. The web app and API run on a VPS/cloud host while file originals stay behind a configurable storage adapter, starting with local storage and Synology-friendly SFTP.

## Current MVP

- Email/password sessions with seeded admin user
- Google OAuth route, enabled when Google credentials are configured
- Chunked/resumable upload API up to 1 GB
- Local storage adapter and SFTP storage adapter interface
- File records, versions, quotas, notifications, audit logs
- Transfer links with public/password/OTP-ready security modes
- Public share page and direct or ZIP download
- Dashboard, files, transfers, workspaces, search, notifications, admin settings
- BullMQ worker for preview jobs with raster image thumbnail support
- Docker Compose stack with Postgres, Redis, app, and worker

## Run With Docker

1. Copy `.env.example` to `.env`.
2. Change `AUTH_SECRET` and admin credentials.
3. Start the stack:

```bash
docker compose up --build
```

4. Open `http://localhost:3000`.

The first app boot runs Prisma generate, pushes the schema, and seeds roles, permissions, a local storage provider, and the admin user.

## Run Locally

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Start the worker in a second terminal:

```bash
npm run worker:dev
```

For local development without Docker, set `DATABASE_URL`, `REDIS_HOST`, `STORAGE_LOCAL_ROOT`, and `UPLOAD_TMP_ROOT` in `.env`.

## Synology DS723+ Storage

Keep the NAS private. Do not expose public DSM/WebDAV/SFTP links to users. Configure an SFTP provider in the admin page or seed/configure a `StorageProvider` record with:

```json
{
  "host": "nas.internal.example",
  "port": 22,
  "username": "nas-transfer",
  "password": "use-env-or-secret-manager",
  "root": "/volume1/nas-transfer-hub",
  "retries": 2
}
```

The app remains the only public download/upload surface.

## Project Structure

- `apps/web`: Next.js app and REST API
- `apps/worker`: BullMQ preview/notification worker
- `packages/database`: Prisma schema, generated client, seed
- `packages/storage`: Local and SFTP storage adapters
- `packages/shared`: API response types, schemas, constants, permissions
- `docs`: API and deployment notes

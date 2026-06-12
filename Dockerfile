FROM node:22-bookworm-slim AS app

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package.json
COPY tsconfig.base.json tsconfig.base.json
COPY prisma.config.ts prisma.config.ts
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/storage/package.json packages/storage/package.json

RUN npm install

COPY . .

RUN npm run db:generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start", "-w", "@nas/web"]

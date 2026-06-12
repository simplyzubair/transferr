import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "packages/database/prisma/schema.prisma",
  migrations: {
    path: "packages/database/prisma/migrations"
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "postgresql://nas:nas@localhost:5432/nas_transfer_hub?schema=public"
  }
});

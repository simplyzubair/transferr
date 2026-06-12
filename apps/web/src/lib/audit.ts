import { headers } from "next/headers";
import { Prisma, prisma } from "@nas/database";

export async function writeAudit(input: {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const headerStore = await headers();
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      ipAddress: headerStore.get("x-forwarded-for")?.split(",")[0] ?? null,
      userAgent: headerStore.get("user-agent"),
      metadata: input.metadata as Prisma.InputJsonValue | undefined
    }
  });
}

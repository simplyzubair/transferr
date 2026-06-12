import { prisma } from "@nas/database";
import { TransferComposer } from "@/components/transfers/transfer-composer";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewTransferPage() {
  const user = await getSessionUser();
  const workspaceIds = user
    ? await prisma.workspaceMember.findMany({ where: { userId: user.id }, select: { workspaceId: true } })
    : [];
  const files = await prisma.file.findMany({
    where:
      user?.role?.slug === "admin"
        ? {}
        : {
            OR: [
              { uploaderId: user?.id },
              { workspaceId: { in: workspaceIds.map((item) => item.workspaceId) } }
            ]
          },
    select: { id: true, name: true, size: true, type: true },
    orderBy: { createdAt: "desc" },
    take: 100
  });
  const workspaces = await prisma.workspace.findMany({
    where: user?.role?.slug === "admin" ? {} : { members: { some: { userId: user?.id } } },
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">New transfer</h1>
        <p className="mt-1 text-sm text-zinc-500">Upload files, choose security, and create a client-ready delivery link.</p>
      </div>
      <TransferComposer files={files} workspaces={workspaces} />
    </div>
  );
}

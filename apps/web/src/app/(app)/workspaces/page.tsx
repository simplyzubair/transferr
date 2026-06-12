import { prisma } from "@nas/database";
import { WorkspaceForm } from "@/components/workspaces/workspace-form";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function WorkspacesPage() {
  const user = await getSessionUser();
  const workspaces = await prisma.workspace.findMany({
    where: user?.role?.slug === "admin" ? {} : { members: { some: { userId: user?.id } } },
    include: {
      members: true,
      _count: { select: { files: true, folders: true, transfers: true } }
    },
    orderBy: { updatedAt: "desc" }
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">Client workspaces</h1>
        <p className="mt-1 text-sm text-zinc-500">Client portals with files, folders, members, transfers, and quotas.</p>
      </div>
      {user?.role?.slug === "admin" ? <WorkspaceForm /> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {workspaces.map((workspace) => (
          <Card key={workspace.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-zinc-950">{workspace.name}</h2>
                  <p className="mt-1 text-sm text-zinc-500">{workspace.clientName ?? "Internal workspace"}</p>
                </div>
                <Badge>{workspace.members.length} members</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <div className="rounded-md bg-zinc-50 p-2">
                  <div className="font-semibold text-zinc-950">{workspace._count.files}</div>
                  <div className="text-xs text-zinc-500">Files</div>
                </div>
                <div className="rounded-md bg-zinc-50 p-2">
                  <div className="font-semibold text-zinc-950">{workspace._count.transfers}</div>
                  <div className="text-xs text-zinc-500">Transfers</div>
                </div>
                <div className="rounded-md bg-zinc-50 p-2">
                  <div className="font-semibold text-zinc-950">{formatBytes(workspace.usedBytes)}</div>
                  <div className="text-xs text-zinc-500">Used</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

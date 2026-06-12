import Link from "next/link";
import { prisma } from "@nas/database";
import { ArrowRight, Files, FolderOpen, Send, Server } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { formatBytes, formatDate } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  const ownWhere = user?.role?.slug === "admin" ? {} : { uploaderId: user?.id };
  const [fileCount, transferCount, workspaceCount, recentFiles, recentTransfers, provider] = await Promise.all([
    prisma.file.count({ where: ownWhere }),
    prisma.transfer.count({ where: user?.role?.slug === "admin" ? {} : { ownerId: user?.id } }),
    prisma.workspace.count({ where: user?.role?.slug === "admin" ? {} : { members: { some: { userId: user?.id } } } }),
    prisma.file.findMany({ where: ownWhere, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.transfer.findMany({
      where: user?.role?.slug === "admin" ? {} : { ownerId: user?.id },
      include: { shareLinks: true },
      orderBy: { createdAt: "desc" },
      take: 5
    }),
    prisma.storageProvider.findFirst({ where: { isDefault: true } })
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">Transfers, storage health, and recent client delivery activity.</p>
        </div>
        <Link className={buttonVariants()} href="/transfers/new">
          <Send className="h-4 w-4" />
          New transfer
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Files", value: fileCount, icon: Files },
          { label: "Transfers", value: transferCount, icon: Send },
          { label: "Workspaces", value: workspaceCount, icon: FolderOpen },
          { label: "Storage", value: provider?.type ?? "LOCAL", icon: Server }
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <div className="text-sm text-zinc-500">{stat.label}</div>
                  <div className="mt-1 text-2xl font-semibold text-zinc-950">{stat.value}</div>
                </div>
                <Icon className="h-5 w-5 text-emerald-700" />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent files</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentFiles.map((file) => (
              <div key={file.id} className="flex items-center justify-between gap-3 rounded-md border border-zinc-100 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-zinc-900">{file.name}</div>
                  <div className="text-xs text-zinc-500">{formatBytes(file.size)}</div>
                </div>
                <div className="text-xs text-zinc-500">{formatDate(file.createdAt)}</div>
              </div>
            ))}
            {recentFiles.length === 0 ? <p className="text-sm text-zinc-500">No files yet.</p> : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent transfers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentTransfers.map((transfer) => (
              <div key={transfer.id} className="flex items-center justify-between gap-3 rounded-md border border-zinc-100 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-zinc-900">{transfer.title}</div>
                  <div className="text-xs text-zinc-500">{transfer.downloadCount} downloads</div>
                </div>
                {transfer.shareLinks[0]?.token ? (
                  <Link className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800" href={`/share/${transfer.shareLinks[0].token}`}>
                    Open <ArrowRight className="h-3 w-3" />
                  </Link>
                ) : null}
              </div>
            ))}
            {recentTransfers.length === 0 ? <p className="text-sm text-zinc-500">No transfers yet.</p> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

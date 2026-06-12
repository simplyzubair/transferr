import { prisma } from "@nas/database";
import { AdminSettings } from "@/components/admin/admin-settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [users, providers, auditLogs, accessGrants] = await Promise.all([
    prisma.user.findMany({ include: { role: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.storageProvider.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.publicAccessGrant.findMany({ include: { workspace: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 20 })
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">Admin settings</h1>
        <p className="mt-1 text-sm text-zinc-500">Users, permissions, storage providers, quotas, and audit history.</p>
      </div>
      <AdminSettings />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {users.map((user) => (
              <div key={user.id} className="flex items-center justify-between gap-3 rounded-md border border-zinc-100 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium text-zinc-900">{user.name ?? user.email}</div>
                  <div className="truncate text-xs text-zinc-500">{user.email}</div>
                </div>
                <Badge>{user.role?.slug ?? "none"}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Storage providers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {providers.map((provider) => (
              <div key={provider.id} className="rounded-md border border-zinc-100 px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-medium text-zinc-900">{provider.name}</div>
                  <Badge>{provider.isDefault ? "Default" : provider.type}</Badge>
                </div>
                <div className="mt-1 text-xs text-zinc-500">{provider.type}</div>
              </div>
            ))}
            {providers.length === 0 ? <p className="text-sm text-zinc-500">Local fallback storage is active.</p> : null}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Public access links</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {accessGrants.map((grant) => (
            <div key={grant.id} className="flex flex-col gap-2 rounded-md border border-zinc-100 px-3 py-2 text-sm md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="truncate font-medium text-zinc-900">{grant.name}</div>
                <div className="truncate text-xs text-zinc-500">/access/{grant.token} · {grant.workspace?.name ?? "General storage"}</div>
              </div>
              <div className="flex gap-2">
                <Badge>{grant.allowUpload ? "Upload" : "No upload"}</Badge>
                <Badge>{grant.allowDownload ? "Download" : "No download"}</Badge>
              </div>
            </div>
          ))}
          {accessGrants.length === 0 ? <p className="text-sm text-zinc-500">No public access links yet.</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Audit logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {auditLogs.map((log) => (
            <div key={log.id} className="flex items-center justify-between gap-3 rounded-md bg-zinc-50 px-3 py-2 text-sm">
              <span className="font-medium text-zinc-900">{log.action}</span>
              <span className="text-xs text-zinc-500">{log.entity}</span>
            </div>
          ))}
          <div className="text-xs text-zinc-500">Quota usage is tracked per user/workspace; uploaded bytes currently total {formatBytes(users.reduce((sum, user) => sum + user.usedBytes, 0n))}.</div>
        </CardContent>
      </Card>
    </div>
  );
}

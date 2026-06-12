import { prisma } from "@nas/database";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getSessionUser();
  const notifications = await prisma.notification.findMany({
    where: { userId: user?.id },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">Notifications</h1>
        <p className="mt-1 text-sm text-zinc-500">Upload, download, invite, and quota events.</p>
      </div>
      <div className="grid gap-3">
        {notifications.map((notification) => (
          <Card key={notification.id}>
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-zinc-950">{notification.title}</h2>
                  <Badge>{notification.type}</Badge>
                </div>
                {notification.body ? <p className="mt-1 text-sm text-zinc-500">{notification.body}</p> : null}
              </div>
              <div className="shrink-0 text-xs text-zinc-500">{formatDate(notification.createdAt)}</div>
            </CardContent>
          </Card>
        ))}
        {notifications.length === 0 ? <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-sm text-zinc-500">No notifications yet.</p> : null}
      </div>
    </div>
  );
}

import Link from "next/link";
import { prisma } from "@nas/database";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function TransfersPage() {
  const user = await getSessionUser();
  const transfers = await prisma.transfer.findMany({
    where: user?.role?.slug === "admin" ? {} : { ownerId: user?.id },
    include: { files: { include: { file: true } }, shareLinks: true },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">Transfers</h1>
          <p className="mt-1 text-sm text-zinc-500">Track link views, downloads, expiry, and recipients.</p>
        </div>
        <Link className={buttonVariants()} href="/transfers/new">
          New transfer
        </Link>
      </div>
      <div className="grid gap-3">
        {transfers.map((transfer) => (
          <Card key={transfer.id}>
            <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-zinc-950">{transfer.title}</h2>
                  <Badge>{transfer.security}</Badge>
                  <Badge>{transfer.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-zinc-500">
                  {transfer.files.length} files · {transfer.viewCount} views · {transfer.downloadCount} downloads · expires {formatDate(transfer.expiresAt)}
                </p>
              </div>
              {transfer.shareLinks[0]?.token ? (
                <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={`/share/${transfer.shareLinks[0].token}`}>
                  Open link
                </Link>
              ) : null}
            </CardContent>
          </Card>
        ))}
        {transfers.length === 0 ? <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-sm text-zinc-500">No transfers yet.</p> : null}
      </div>
    </div>
  );
}

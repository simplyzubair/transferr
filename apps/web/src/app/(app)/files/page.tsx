import { prisma } from "@nas/database";
import { FileTable } from "@/components/files/file-table";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function FilesPage() {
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
    include: {
      uploader: { select: { name: true, email: true } },
      workspace: { select: { name: true } }
    },
    orderBy: { createdAt: "desc" },
    take: 200
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">Files</h1>
        <p className="mt-1 text-sm text-zinc-500">Uploaded originals and versioned storage records.</p>
      </div>
      <FileTable files={files} />
    </div>
  );
}

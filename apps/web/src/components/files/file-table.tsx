import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatBytes, formatDate } from "@/lib/utils";

type FileRow = {
  id: string;
  name: string;
  type: string;
  size: bigint | string | number;
  createdAt: Date | string;
  uploader?: { name: string | null; email: string } | null;
  workspace?: { name: string } | null;
};

export function FileTable({ files }: { files: FileRow[] }) {
  if (files.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
        No files have been uploaded yet.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-zinc-100 bg-zinc-50 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Workspace</th>
              <th className="px-4 py-3">Uploader</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {files.map((file) => (
              <tr key={file.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-zinc-950">{file.name}</div>
                      <div className="truncate text-xs text-zinc-500">{file.type}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge>{file.workspace?.name ?? "General"}</Badge>
                </td>
                <td className="px-4 py-3 text-zinc-600">{file.uploader?.name ?? file.uploader?.email ?? "Unknown"}</td>
                <td className="px-4 py-3 text-zinc-600">{formatBytes(file.size)}</td>
                <td className="px-4 py-3 text-zinc-600">{formatDate(file.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={`/api/files/${file.id}/download`}>
                    <Download className="h-4 w-4" />
                    Download
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

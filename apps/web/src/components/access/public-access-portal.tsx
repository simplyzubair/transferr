"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { Download, KeyRound, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { formatBytes, formatDate } from "@/lib/utils";

type AccessGrant = {
  id: string;
  name: string;
  allowUpload: boolean;
  allowDownload: boolean;
  workspace?: { id: string; name: string } | null;
  folder?: { id: string; name: string } | null;
  expiresAt?: string | null;
};

type AccessFile = {
  id: string;
  name: string;
  type: string;
  size: string | number;
  createdAt: string;
};

async function readJson(response: Response) {
  const result = await response.json();
  if (!result.success) throw new Error(result.error?.message ?? "Request failed");
  return result.data;
}

export function PublicAccessPortal({ token }: { token: string }) {
  const [phrase, setPhrase] = useState("");
  const [grant, setGrant] = useState<AccessGrant | null>(null);
  const [files, setFiles] = useState<AccessFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  async function refreshFiles() {
    if (!grant?.allowDownload) return;
    const data = await readJson(await fetch(`/api/public-access/${token}/files`));
    setFiles(data.files);
  }

  async function unlock(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError(null);
    try {
      const data = await readJson(
        await fetch(`/api/public-access/${token}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-access-passphrase": phrase
          },
          body: JSON.stringify({ passphrase: phrase })
        })
      );
      setGrant(data.grant);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Access failed.");
    }
  }

  useEffect(() => {
    if (grant) void refreshFiles().catch(() => undefined);
  }, [grant]);

  async function uploadFile(file: File) {
    setUploading(true);
    setProgress(0);
    setError(null);
    try {
      const session = await readJson(
        await fetch(`/api/public-access/${token}/upload-sessions`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-access-passphrase": phrase
          },
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type || "application/octet-stream",
            size: file.size,
            duplicateBehavior: "keep-both"
          })
        })
      );

      for (let index = 0; index < session.totalChunks; index += 1) {
        const chunk = file.slice(index * session.chunkSize, Math.min(file.size, (index + 1) * session.chunkSize));
        await readJson(
          await fetch(`/api/public-access/${token}/upload-sessions/${session.uploadId}/chunks/${index}`, {
            method: "PUT",
            headers: { "x-access-passphrase": phrase },
            body: chunk
          })
        );
        setProgress(Math.round(((index + 1) / session.totalChunks) * 100));
      }

      await readJson(
        await fetch(`/api/public-access/${token}/upload-sessions/${session.uploadId}/complete`, {
          method: "POST",
          headers: { "x-access-passphrase": phrase }
        })
      );
      await refreshFiles();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  if (!grant) {
    return (
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <CardTitle>Enter access phrase</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={unlock} className="space-y-3">
            <Input value={phrase} onChange={(event) => setPhrase(event.target.value)} type="password" placeholder="Access phrase" />
            <Button className="w-full">
              <KeyRound className="h-4 w-4" />
              Continue
            </Button>
            {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">{grant.name}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {grant.workspace?.name ?? "General storage"} · expires {formatDate(grant.expiresAt)}
        </p>
      </div>

      {grant.allowUpload ? (
        <Card>
          <CardHeader>
            <CardTitle>Upload to transferr</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-6 py-8 text-center hover:bg-zinc-100">
              <UploadCloud className="h-7 w-7 text-emerald-700" />
              <span className="mt-2 text-sm font-medium text-zinc-900">Choose files</span>
              <input className="sr-only" type="file" onChange={(event) => event.target.files?.[0] && uploadFile(event.target.files[0])} />
            </label>
            {uploading ? (
              <div className="flex items-center gap-3">
                <Progress value={progress} />
                <span className="w-12 text-right text-xs text-zinc-500">{progress}%</span>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {grant.allowDownload ? (
        <Card>
          <CardHeader>
            <CardTitle>Available files</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {files.map((file) => (
              <div key={file.id} className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 px-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-zinc-950">{file.name}</div>
                  <div className="text-xs text-zinc-500">{formatBytes(file.size)} · {formatDate(file.createdAt)}</div>
                </div>
                <a className="inline-flex items-center gap-1 text-sm font-medium text-emerald-800" href={`/api/public-access/${token}/download?fileId=${file.id}`}>
                  <Download className="h-4 w-4" />
                  Download
                </a>
              </div>
            ))}
            {files.length === 0 ? <p className="text-sm text-zinc-500">No files are available yet.</p> : null}
          </CardContent>
        </Card>
      ) : null}

      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

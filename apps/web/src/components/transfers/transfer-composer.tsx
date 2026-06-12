"use client";

import { useMemo, useState } from "react";
import { Check, Copy, FileUp, Link2, Send, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatBytes } from "@/lib/utils";

type ExistingFile = {
  id: string;
  name: string;
  size: bigint | string | number;
  type: string;
};

type Workspace = {
  id: string;
  name: string;
};

type UploadedFile = ExistingFile & {
  progress: number;
  status: "queued" | "uploading" | "complete" | "failed";
};

async function jsonOrThrow(response: Response) {
  const result = await response.json();
  if (!result.success) throw new Error(result.error?.message ?? "Request failed");
  return result.data;
}

export function TransferComposer({
  files,
  workspaces
}: {
  files: ExistingFile[];
  workspaces: Workspace[];
}) {
  const [title, setTitle] = useState("Design delivery");
  const [message, setMessage] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [security, setSecurity] = useState<"PUBLIC" | "PASSWORD" | "EMAIL_OTP">("PUBLIC");
  const [deliveryMode, setDeliveryMode] = useState<"PREVIEW" | "DIRECT">("PREVIEW");
  const [expiryPreset, setExpiryPreset] = useState("30d");
  const [password, setPassword] = useState("");
  const [recipients, setRecipients] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploaded, setUploaded] = useState<UploadedFile[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);

  const allFiles = useMemo(() => [...uploaded.filter((file) => file.status === "complete"), ...files], [uploaded, files]);
  const selectedCount = selectedIds.length;

  function expiryDate() {
    if (expiryPreset === "never") return null;
    const days = expiryPreset === "7d" ? 7 : expiryPreset === "90d" ? 90 : 30;
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString();
  }

  async function uploadFile(file: File) {
    const session = await jsonOrThrow(
      await fetch("/api/upload-sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          size: file.size,
          workspaceId: workspaceId || undefined,
          destinationType: workspaceId ? "workspace" : "general",
          duplicateBehavior: "keep-both"
        })
      })
    );

    const totalChunks = session.totalChunks as number;
    const chunkSize = session.chunkSize as number;
    for (let index = 0; index < totalChunks; index += 1) {
      const chunk = file.slice(index * chunkSize, Math.min(file.size, (index + 1) * chunkSize));
      await jsonOrThrow(
        await fetch(`/api/upload-sessions/${session.uploadId}/chunks/${index}`, {
          method: "PUT",
          body: chunk
        })
      );
      setUploaded((current) =>
        current.map((item) =>
          item.name === file.name && Number(item.size) === file.size
            ? { ...item, progress: Math.round(((index + 1) / totalChunks) * 100), status: "uploading" }
            : item
        )
      );
    }

    const completed = await jsonOrThrow(
      await fetch(`/api/upload-sessions/${session.uploadId}/complete`, {
        method: "POST"
      })
    );
    const completedFile = completed.file as ExistingFile;
    setSelectedIds((current) => [...new Set([...current, completedFile.id])]);
    setUploaded((current) =>
      current.map((item) =>
        item.name === file.name && Number(item.size) === file.size
          ? { ...completedFile, progress: 100, status: "complete" }
          : item
      )
    );
  }

  async function onFilesPicked(list: FileList | null) {
    const picked = Array.from(list ?? []);
    if (picked.length === 0) return;
    setBusy(true);
    setNotice(null);
    setShareLink(null);
    setUploaded((current) => [
      ...picked.map((file) => ({
        id: `${file.name}-${file.size}-${Date.now()}`,
        name: file.name,
        size: file.size,
        type: file.type || "application/octet-stream",
        progress: 0,
        status: "queued" as const
      })),
      ...current
    ]);

    for (const file of picked) {
      try {
        await uploadFile(file);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Upload failed.");
        setUploaded((current) =>
          current.map((item) =>
            item.name === file.name && Number(item.size) === file.size ? { ...item, status: "failed", progress: 0 } : item
          )
        );
      }
    }
    setBusy(false);
  }

  async function createTransfer() {
    if (selectedIds.length === 0) {
      setNotice("Select or upload at least one file.");
      return;
    }
    setBusy(true);
    setNotice(null);
    setShareLink(null);
    try {
      const data = await jsonOrThrow(
        await fetch("/api/transfers", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title,
            message: message || undefined,
            fileIds: selectedIds,
            recipients: recipients
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
            deliveryMode,
            expiresAt: expiryDate(),
            security,
            password: security === "PASSWORD" ? password : undefined
          })
        })
      );
      setShareLink(data.link);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Transfer creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!shareLink) return;
    await navigator.clipboard.writeText(shareLink);
    setNotice("Link copied.");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Upload files</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center hover:bg-zinc-100">
              <UploadCloud className="h-8 w-8 text-emerald-700" />
              <span className="mt-3 text-sm font-medium text-zinc-900">Drop files here or choose from your device</span>
              <span className="mt-1 text-xs text-zinc-500">Chunked uploads support files up to 1 GB</span>
              <input className="sr-only" type="file" multiple onChange={(event) => onFilesPicked(event.target.files)} />
            </label>

            {uploaded.length ? (
              <div className="space-y-3">
                {uploaded.map((file) => (
                  <div key={file.id} className="rounded-md border border-zinc-200 p-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-zinc-900">{file.name}</span>
                      <span className="shrink-0 text-zinc-500">{file.status}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <Progress value={file.progress} />
                      <span className="w-12 text-right text-xs text-zinc-500">{file.progress}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Files in this transfer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2">
              {allFiles.length ? (
                allFiles.map((file) => (
                  <label
                    key={file.id}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-zinc-200 px-3 py-2 hover:bg-zinc-50"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(file.id)}
                        onChange={(event) =>
                          setSelectedIds((current) =>
                            event.target.checked ? [...current, file.id] : current.filter((id) => id !== file.id)
                          )
                        }
                      />
                      <FileUp className="h-4 w-4 text-zinc-500" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-zinc-900">{file.name}</span>
                        <span className="block text-xs text-zinc-500">{formatBytes(file.size)}</span>
                      </span>
                    </span>
                  </label>
                ))
              ) : (
                <p className="text-sm text-zinc-500">Upload files or choose existing files to begin.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transfer settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-800">Title</label>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-800">Message</label>
            <Textarea value={message} onChange={(event) => setMessage(event.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-800">Destination</label>
            <Select value={workspaceId} onChange={(event) => setWorkspaceId(event.target.value)}>
              <option value="">General storage</option>
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-800">Delivery</label>
              <Select value={deliveryMode} onChange={(event) => setDeliveryMode(event.target.value as "PREVIEW" | "DIRECT")}>
                <option value="PREVIEW">Preview page</option>
                <option value="DIRECT">Direct download</option>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-800">Expiry</label>
              <Select value={expiryPreset} onChange={(event) => setExpiryPreset(event.target.value)}>
                <option value="never">Never</option>
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="90d">90 days</option>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-800">Security</label>
            <Select value={security} onChange={(event) => setSecurity(event.target.value as "PUBLIC" | "PASSWORD" | "EMAIL_OTP")}>
              <option value="PUBLIC">Public link</option>
              <option value="PASSWORD">Password protected</option>
              <option value="EMAIL_OTP">Email OTP ready</option>
            </Select>
          </div>
          {security === "PASSWORD" ? (
            <Input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Link password" />
          ) : null}
          <Input
            value={recipients}
            onChange={(event) => setRecipients(event.target.value)}
            placeholder="Recipients, comma separated"
          />
          <Button className="w-full" disabled={busy || selectedCount === 0} onClick={createTransfer}>
            <Send className="h-4 w-4" />
            Create transfer
          </Button>
          {shareLink ? (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-900">
                <Check className="h-4 w-4" />
                Transfer ready
              </div>
              <div className="mt-2 flex gap-2">
                <Input readOnly value={shareLink} />
                <Button type="button" variant="outline" size="icon" onClick={copyLink} title="Copy link">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <a className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-emerald-800" href={shareLink}>
                <Link2 className="h-4 w-4" />
                Open link
              </a>
            </div>
          ) : null}
          {notice ? <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Download, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBytes } from "@/lib/utils";

type ShareFile = {
  id: string;
  name: string;
  size: string | number | bigint;
  type: string;
};

export function ShareDownload({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [locked, setLocked] = useState(false);
  const [title, setTitle] = useState("Transfer");
  const [message, setMessage] = useState<string | null>(null);
  const [files, setFiles] = useState<ShareFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load(secret?: string) {
    setError(null);
    const response = await fetch(`/api/share-links/${token}${secret ? `?password=${encodeURIComponent(secret)}` : ""}`);
    const result = await response.json();
    if (!result.success) {
      setError(result.error?.message ?? "This link cannot be opened.");
      return;
    }
    setLocked(result.data.locked);
    setTitle(result.data.transfer.title);
    setMessage(result.data.transfer.message);
    setFiles(result.data.transfer.files?.map((item: { file: ShareFile }) => item.file) ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  const secret = password ? `?password=${encodeURIComponent(password)}` : "";

  return (
    <div className="mx-auto w-full max-w-3xl rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">{title}</h1>
          {message ? <p className="mt-2 text-sm text-zinc-600">{message}</p> : null}
        </div>
        {locked ? <Lock className="h-5 w-5 text-amber-600" /> : null}
      </div>

      {locked ? (
        <div className="mt-6 flex gap-2">
          <Input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Link password" />
          <Button onClick={() => load(password)}>Unlock</Button>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {files.map((file) => (
            <div key={file.id} className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 px-3 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-zinc-950">{file.name}</div>
                <div className="text-xs text-zinc-500">{formatBytes(file.size)}</div>
              </div>
              <a className="text-sm font-medium text-emerald-800" href={`/api/share-links/${token}/download?fileId=${file.id}${password ? `&password=${encodeURIComponent(password)}` : ""}`}>
                Download
              </a>
            </div>
          ))}
          {files.length > 1 ? (
            <Button onClick={() => window.location.assign(`/api/share-links/${token}/download${secret}`)}>
              <Download className="h-4 w-4" />
              Download ZIP
            </Button>
          ) : null}
        </div>
      )}
      {error ? <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

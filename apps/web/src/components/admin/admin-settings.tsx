"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Database, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function AdminSettings() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("ChangeMe123!");
  const [roleSlug, setRoleSlug] = useState("team-member");
  const [providerType, setProviderType] = useState("LOCAL");
  const [providerName, setProviderName] = useState("Synology SFTP");
  const [storageRoot, setStorageRoot] = useState("./storage/files");
  const [sftpHost, setSftpHost] = useState("");
  const [sftpUser, setSftpUser] = useState("");
  const [sftpPassword, setSftpPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [accessName, setAccessName] = useState("Client access");
  const [accessPhrase, setAccessPhrase] = useState("");
  const [allowUpload, setAllowUpload] = useState(true);
  const [allowDownload, setAllowDownload] = useState(true);
  const [accessLink, setAccessLink] = useState<string | null>(null);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: userEmail, name: userName || undefined, password, roleSlug })
    });
    const result = await response.json();
    setNotice(result.success ? "User created." : result.error?.message ?? "Could not create user.");
    if (result.success) {
      setUserEmail("");
      setUserName("");
      router.refresh();
    }
  }

  async function createProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const config =
      providerType === "LOCAL"
        ? { root: storageRoot }
        : {
            host: sftpHost,
            port: 22,
            username: sftpUser,
            password: sftpPassword,
            root: storageRoot,
            retries: 2
          };
    const response = await fetch("/api/admin/storage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: providerName, type: providerType, isDefault: true, config })
    });
    const result = await response.json();
    setNotice(result.success ? "Storage provider saved." : result.error?.message ?? "Could not save storage.");
    if (result.success) router.refresh();
  }

  async function createAccessGrant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccessLink(null);
    const response = await fetch("/api/admin/access-grants", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: accessName,
        passphrase: accessPhrase,
        allowUpload,
        allowDownload
      })
    });
    const result = await response.json();
    if (!result.success) {
      setNotice(result.error?.message ?? "Could not create access link.");
      return;
    }
    setAccessLink(result.data.grant.accessUrl);
    setNotice("Public access link created.");
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Create user</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createUser} className="space-y-3">
            <Input value={userEmail} onChange={(event) => setUserEmail(event.target.value)} placeholder="Email" />
            <Input value={userName} onChange={(event) => setUserName(event.target.value)} placeholder="Name" />
            <Input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Temporary password" />
            <Select value={roleSlug} onChange={(event) => setRoleSlug(event.target.value)}>
              <option value="team-member">Team member</option>
              <option value="client">Client</option>
              <option value="admin">Admin</option>
            </Select>
            <Button>
              <UserPlus className="h-4 w-4" />
              Add user
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Storage provider</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createProvider} className="space-y-3">
            <Input value={providerName} onChange={(event) => setProviderName(event.target.value)} placeholder="Provider name" />
            <Select value={providerType} onChange={(event) => setProviderType(event.target.value)}>
              <option value="LOCAL">Local</option>
              <option value="SFTP">Synology SFTP</option>
            </Select>
            <Input value={storageRoot} onChange={(event) => setStorageRoot(event.target.value)} placeholder="Storage root" />
            {providerType === "SFTP" ? (
              <>
                <Input value={sftpHost} onChange={(event) => setSftpHost(event.target.value)} placeholder="NAS host" />
                <Input value={sftpUser} onChange={(event) => setSftpUser(event.target.value)} placeholder="NAS username" />
                <Input
                  value={sftpPassword}
                  onChange={(event) => setSftpPassword(event.target.value)}
                  placeholder="NAS password"
                  type="password"
                />
              </>
            ) : null}
            <Button>
              <Database className="h-4 w-4" />
              Save provider
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Public NAS access</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createAccessGrant} className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto_auto]">
            <Input value={accessName} onChange={(event) => setAccessName(event.target.value)} placeholder="Access name" />
            <Input value={accessPhrase} onChange={(event) => setAccessPhrase(event.target.value)} placeholder="Phrase or password" />
            <label className="flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm text-zinc-700">
              <input type="checkbox" checked={allowUpload} onChange={(event) => setAllowUpload(event.target.checked)} />
              Upload
            </label>
            <label className="flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm text-zinc-700">
              <input type="checkbox" checked={allowDownload} onChange={(event) => setAllowDownload(event.target.checked)} />
              Download
            </label>
            <Button disabled={!accessName || accessPhrase.length < 8}>Create link</Button>
          </form>
          {accessLink ? (
            <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-3">
              <div className="text-sm font-medium text-emerald-900">Share this link with the phrase:</div>
              <Input className="mt-2" readOnly value={accessLink} />
            </div>
          ) : null}
        </CardContent>
      </Card>
      {notice ? <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 xl:col-span-2">{notice}</p> : null}
    </div>
  );
}

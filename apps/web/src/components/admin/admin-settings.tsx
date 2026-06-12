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
      {notice ? <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 xl:col-span-2">{notice}</p> : null}
    </div>
  );
}

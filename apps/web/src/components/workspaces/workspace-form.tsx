"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WorkspaceForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const response = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, clientName: clientName || undefined })
    });
    const result = await response.json();
    setLoading(false);
    if (!result.success) {
      setError(result.error?.message ?? "Could not create workspace.");
      return;
    }
    setName("");
    setClientName("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_auto]">
      <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Workspace name" />
      <Input value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder="Client name" />
      <Button disabled={loading || !name}>
        <Plus className="h-4 w-4" />
        Create
      </Button>
      {error ? <p className="md:col-span-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
    </form>
  );
}

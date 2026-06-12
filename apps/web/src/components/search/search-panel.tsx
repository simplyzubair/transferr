"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileTable } from "@/components/files/file-table";

export function SearchPanel() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (type) params.set("type", type);
    const response = await fetch(`/api/search?${params}`);
    const result = await response.json();
    setLoading(false);
    setResults(result.success ? result.data.files : []);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={search} className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_auto]">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="File name, client, tag" />
        <Input value={type} onChange={(event) => setType(event.target.value)} placeholder="Type, e.g. image/pdf" />
        <Button disabled={loading}>
          <Search className="h-4 w-4" />
          Search
        </Button>
      </form>
      <FileTable files={results} />
    </div>
  );
}

import { SearchPanel } from "@/components/search/search-panel";

export default function SearchPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-950">Search</h1>
        <p className="mt-1 text-sm text-zinc-500">Find files by name, type, workspace, uploader, size, date, and tags.</p>
      </div>
      <SearchPanel />
    </div>
  );
}

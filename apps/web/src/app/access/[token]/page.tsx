import { PublicAccessPortal } from "@/components/access/public-access-portal";

export default async function AccessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 text-zinc-950">
      <div className="mx-auto mb-6 max-w-4xl">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-sm font-bold text-white">
            tf
          </span>
          <div>
            <div className="text-sm font-semibold">transferr</div>
            <div className="text-xs text-zinc-500">Private NAS access through a secure web link</div>
          </div>
        </div>
      </div>
      <PublicAccessPortal token={token} />
    </main>
  );
}

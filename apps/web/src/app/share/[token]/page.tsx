import { ShareDownload } from "@/components/share/share-download";

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 text-zinc-950">
      <div className="mx-auto mb-6 max-w-3xl">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-sm font-bold text-white">
            NH
          </span>
          <div>
            <div className="text-sm font-semibold">NAS Transfer Hub</div>
            <div className="text-xs text-zinc-500">Secure file delivery</div>
          </div>
        </div>
      </div>
      <ShareDownload token={token} />
    </main>
  );
}

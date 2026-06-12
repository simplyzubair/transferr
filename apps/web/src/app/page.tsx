import { redirect } from "next/navigation";
import { ArrowRight, ShieldCheck, UploadCloud, Workflow } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-950">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1fr_420px]">
        <section className="space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              Private NAS storage, public client delivery
            </div>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-normal text-zinc-950 sm:text-5xl">
              NAS Transfer Hub
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-zinc-600">
              Send large design files, collect client uploads, and manage shared workspaces while keeping originals behind a secure storage adapter.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: UploadCloud, label: "Chunked uploads", text: "Reliable 1 GB transfer flow." },
              { icon: ArrowRight, label: "Secure links", text: "Public, password, and OTP-ready." },
              { icon: Workflow, label: "NAS adapters", text: "Local now, Synology SFTP next." }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
                  <Icon className="h-5 w-5 text-emerald-700" />
                  <div className="mt-3 text-sm font-semibold text-zinc-950">{item.label}</div>
                  <p className="mt-1 text-sm text-zinc-500">{item.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-zinc-950">Sign in</h2>
            <p className="mt-1 text-sm text-zinc-500">Seeded local admin credentials are prefilled for first setup.</p>
          </div>
          <LoginForm />
        </section>
      </div>
    </main>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Bell, FolderOpen, HardDrive, LayoutDashboard, Search, Send, Settings, Users } from "lucide-react";
import { getSessionUser, publicUser } from "@/lib/auth";
import { LogoutButton } from "@/components/layout/logout-button";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transfers/new", label: "New transfer", icon: Send },
  { href: "/files", label: "Files", icon: HardDrive },
  { href: "/workspaces", label: "Workspaces", icon: FolderOpen },
  { href: "/search", label: "Search", icon: Search },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/admin", label: "Admin", icon: Settings }
];

export async function AppShell({ children }: { children: ReactNode }) {
  const session = await getSessionUser();
  if (!session) redirect("/");
  const user = publicUser(session);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-sm font-bold text-white">
              NH
            </span>
            <span>
              <span className="block text-sm font-semibold leading-4">NAS Transfer Hub</span>
              <span className="block text-xs text-zinc-500">Secure client file delivery</span>
            </span>
          </Link>
          <LogoutButton />
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_1fr] lg:px-8">
        <aside className="lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
          <div className="rounded-lg border border-zinc-200 bg-white p-2 shadow-sm">
            <nav className="grid gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 border-t border-zinc-100 px-3 py-3 text-xs text-zinc-500">
              <div className="flex items-center gap-2 text-zinc-700">
                <Users className="h-4 w-4" />
                <span className="truncate">{user.name ?? user.email}</span>
              </div>
              <div className="mt-1 truncate">{user.role}</div>
            </div>
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

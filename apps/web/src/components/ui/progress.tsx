import { cn } from "@/lib/utils";

export function Progress({ value, className }: { value: number; className?: string }) {
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-zinc-100", className)}>
      <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${bounded}%` }} />
    </div>
  );
}

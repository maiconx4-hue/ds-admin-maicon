import { cn } from "@/lib/utils";

/** Wordmark "você telecom" in the brand orange. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="grid size-11 place-items-center rounded-2xl bg-brand text-brand-foreground shadow-lg shadow-brand/30">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M5 9a10 10 0 0 1 14 0" /><path d="M8 12.5a5.5 5.5 0 0 1 8 0" /><circle cx="12" cy="16.5" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <div className="leading-none">
        <div className="text-2xl font-bold tracking-tight text-brand">você</div>
        <div className="text-sm font-medium tracking-[0.2em] text-brand/80 uppercase">telecom</div>
      </div>
    </div>
  );
}

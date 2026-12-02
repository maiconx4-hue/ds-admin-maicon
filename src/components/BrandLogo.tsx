import logoUrl from "@/assets/voce-telecom-logo.png.asset.json";
import { cn } from "@/lib/utils";

/** Wordmark "você telecom" — the official brand mark, served from the project's asset CDN. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <img
      src={logoUrl.url}
      alt="Você Telecom"
      width={512}
      height={208}
      className={cn("h-14 w-auto shrink-0 select-none", className)}
    />
  );
}

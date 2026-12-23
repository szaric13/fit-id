import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[1.625rem] leading-none tracking-tight whitespace-nowrap",
        className,
      )}
    >
      FIT ID
    </span>
  );
}

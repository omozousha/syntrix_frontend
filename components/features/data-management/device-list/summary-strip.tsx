"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function SummaryStripShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex snap-x divide-x divide-border/40 overflow-x-auto rounded-2xl border border-border/60 bg-card shadow-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

export function SummarySegment({
  label,
  value,
  caption,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone?: "positive" | "attention";
}) {
  return (
    <div className="min-w-36 flex-1 snap-start p-3">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </div>
      <p
        className={`mt-1 truncate font-mono text-xl font-semibold leading-none tabular-nums ${
          tone === "attention"
            ? "text-amber-600 dark:text-amber-400"
            : tone === "positive"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-foreground"
        }`}
        title={value}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-xs text-muted-foreground" title={caption}>
        {caption}
      </p>
    </div>
  );
}

export function SummarySegmentSkeleton({ count }: { count: number }) {
  return (
    <SummaryStripShell>
      {[...Array(count)].map((_, i) => (
        <div key={i} className="min-w-36 flex-1 space-y-2 p-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-12" />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </SummaryStripShell>
  );
}

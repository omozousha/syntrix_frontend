"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type MetricTone = "neutral" | "blue" | "amber" | "red" | "green";

const TONE_ICON_CLASS: Record<MetricTone, string> = {
  neutral: "text-muted-foreground",
  blue: "text-sky-500",
  amber: "text-amber-500",
  red: "text-rose-500",
  green: "text-emerald-500",
};

export function DashboardMetricStrip({ children }: { children: ReactNode }) {
  return (
    <div className="flex snap-x divide-x divide-border/40 overflow-x-auto rounded-2xl border border-border/60 bg-card shadow-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

export function DashboardMetricCard({
  label,
  value,
  caption,
  badge,
  tone = "neutral",
  icon: Icon,
  loading = false,
  trend,
}: {
  label: string;
  value: number | string;
  caption?: string;
  badge?: string;
  tone?: MetricTone;
  icon?: LucideIcon;
  loading?: boolean;
  trend?: { direction: "up" | "down" | "flat"; label: string };
}) {
  const TrendIcon = trend?.direction === "up" ? ArrowUp : trend?.direction === "down" ? ArrowDown : Minus;
  const trendColor =
    trend?.direction === "up"
      ? "text-emerald-600 dark:text-emerald-400"
      : trend?.direction === "down"
        ? "text-rose-600 dark:text-rose-400"
        : "text-muted-foreground";

  return (
    <div className="min-w-40 flex-1 snap-start p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {Icon ? <Icon className={`size-3.5 shrink-0 ${TONE_ICON_CLASS[tone]}`} aria-hidden="true" /> : null}
          <span className="truncate">{label}</span>
        </div>
        {badge ? (
          <span className="shrink-0 rounded-full border border-border/60 bg-background/50 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
            {badge}
          </span>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="mt-1.5 h-6 w-16" />
      ) : (
        <p className="mt-1 truncate font-mono text-2xl font-semibold leading-none tabular-nums text-foreground" title={String(value)}>
          {value}
        </p>
      )}
      <div className="mt-1 flex min-w-0 items-center gap-1.5">
        {trend ? (
          <span className={`inline-flex shrink-0 items-center gap-0.5 font-mono text-xs tabular-nums ${trendColor}`}>
            <TrendIcon className="size-3" aria-hidden="true" />
            <span>{trend.label}</span>
          </span>
        ) : null}
        {caption ? (
          <p className="truncate text-xs text-muted-foreground" title={caption}>
            {caption}
          </p>
        ) : null}
      </div>
    </div>
  );
}

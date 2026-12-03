"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useTranslate } from "@/lib/use-locale";

export function DashboardSkeleton({
  role = "superadmin",
}: {
  role?: "superadmin" | "adminregion" | "validator";
}) {
  const { t } = useTranslate();
  const isValidator = role === "validator";
  const metricCount = isValidator ? 4 : 5;
  const tabCount = isValidator ? 3 : role === "superadmin" ? 5 : 4;

  return (
    <div
      role="status"
      aria-label={t("skeleton.dashboardAria")}
      className="w-full space-y-4"
    >
      <span className="sr-only">{t("skeleton.dashboardAria")}</span>

      {/* Dashboard Header Skeleton */}
      <div className="rounded-2xl border border-border/60 bg-background p-3.5 shadow-xs sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-4 w-20 rounded-full" />
              <Skeleton className="h-4 w-28 rounded-full" />
            </div>
            <Skeleton className="h-6 w-48 rounded-md sm:h-7 sm:w-64" />
            <Skeleton className="h-3.5 w-72 rounded sm:h-4 sm:w-96" />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <Skeleton className="h-9 w-9 shrink-0 rounded-md" />
            {!isValidator ? <Skeleton className="h-9 w-32 shrink-0 rounded-md sm:w-44" /> : null}
            <Skeleton className="h-9 w-28 shrink-0 rounded-md sm:w-36" />
          </div>
        </div>
      </div>

      {/* Tabs Bar Skeleton */}
      <div
        className={`grid h-auto w-full gap-1 rounded-xl border border-border/50 bg-muted/20 p-1 ${
          isValidator ? "grid-cols-3" : role === "superadmin" ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        {Array.from({ length: tabCount }).map((_, i) => (
          <Skeleton key={`tab-${i}`} className="h-9 w-full rounded-lg" />
        ))}
      </div>

      {/* KPI Metric Cards Skeleton */}
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isValidator ? "xl:grid-cols-4" : "xl:grid-cols-5"}`}>
        {Array.from({ length: metricCount }).map((_, i) => (
          <div key={`kpi-${i}`} className="rounded-2xl border border-border/60 bg-card p-3 shadow-xs space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-8 w-24 rounded-md sm:h-9" />
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Skeleton className="size-4 rounded-sm" />
                <Skeleton className="h-4 w-12 rounded-full" />
              </div>
            </div>
            <div className="border-t border-border/30 pt-1">
              <Skeleton className="h-3 w-3/4 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Chart Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={`chart-${i}`} className="space-y-4 rounded-2xl border border-border/60 bg-card p-4 shadow-xs">
            <div className="space-y-1.5 border-b border-border/40 pb-3">
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-3 w-52 rounded" />
            </div>
            <div className="flex h-48 items-center justify-center">
              {i % 2 === 0 ? (
                <div className="relative flex size-36 items-center justify-center rounded-full border-8 border-muted/70">
                  <div className="size-20 rounded-full border-4 border-muted/50" />
                </div>
              ) : (
                <div className="flex h-36 w-full items-end justify-around gap-2 px-4 pb-2">
                  <Skeleton className="h-16 w-8 rounded-t" />
                  <Skeleton className="h-28 w-8 rounded-t" />
                  <Skeleton className="h-20 w-8 rounded-t" />
                  <Skeleton className="h-32 w-8 rounded-t" />
                  <Skeleton className="h-24 w-8 rounded-t" />
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-2 border-t border-border/30 pt-2">
              <Skeleton className="h-4 w-16 rounded-full" />
              <Skeleton className="h-4 w-20 rounded-full" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-4 shadow-xs">
          <div className="space-y-1.5 border-b border-border/40 pb-3">
            <Skeleton className="h-4 w-40 rounded" />
            <Skeleton className="h-3 w-56 rounded" />
          </div>
          <div className="flex h-44 w-full items-end justify-between gap-1 px-2 pb-2">
            {Array.from({ length: 8 }).map((_, j) => (
              <div key={`trend-bar-${j}`} className="flex flex-1 flex-col items-center gap-1.5">
                <Skeleton className="w-full max-w-[24px] rounded-t" style={{ height: `${25 + ((j * 17) % 65)}px` }} />
                <Skeleton className="h-2.5 w-6 rounded" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-4 shadow-xs">
          <div className="space-y-1.5 border-b border-border/40 pb-3">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-60 rounded" />
          </div>
          <div className="relative flex h-44 w-full items-center justify-center rounded-xl border border-border/40 bg-muted/20">
            <div className="flex flex-col items-center gap-2">
              <div className="size-8 rounded-full border-2 border-primary/40 bg-primary/10 animate-ping motion-reduce:animate-none" />
              <Skeleton className="h-3 w-28 rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
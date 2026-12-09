"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslate } from "@/lib/use-locale";

export type DashboardQueueItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  badge?: string;
  tone?: "neutral" | "blue" | "amber" | "red" | "green";
  onApprove?: () => Promise<void>;
  onReject?: () => Promise<void>;
  actionLoading?: boolean;
};

export function DashboardWorkQueue({
  title,
  description,
  items,
  emptyLabel,
  icon: Icon,
  loading = false,
}: {
  title: string;
  description: string;
  items: DashboardQueueItem[];
  emptyLabel: string;
  icon?: LucideIcon;
  loading?: boolean;
}) {
  const { t } = useTranslate();
  return (
    <Card className="min-w-0 rounded-2xl border-border/60 shadow-xs">
      <CardHeader className="p-3 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
              {Icon ? <Icon className="size-4" /> : null}
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="outline" className="font-mono text-xs tabular-nums">{loading ? "-" : items.length}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 p-3 pt-0" aria-busy={loading}>
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-lg border border-border/60 p-3 shadow-2xs">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-full" />
            </div>
          ))
        ) : items.length ? (
          items.slice(0, 6).map((item) => (
            <div key={item.id} className="flex min-w-0 items-start justify-between gap-3 rounded-lg border border-border/60 bg-background p-3 shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-muted-foreground/30 hover:shadow-xs motion-reduce:transform-none">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`size-2 shrink-0 rounded-full ${toneDotClass(item.tone)} ${item.tone === "red" || item.tone === "amber" ? "animate-pulse" : ""}`}
                    aria-hidden="true"
                  />
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  {item.badge ? <Badge variant={badgeVariant(item.tone)} className="text-xs font-medium">{item.badge}</Badge> : null}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>
                {item.onApprove || item.onReject ? (
                  <div className="mt-2 flex items-center gap-2">
                    {item.onApprove ? (
                      <Button
                        type="button"
                        disabled={item.actionLoading}
                        onClick={item.onApprove}
                        size="sm"
                        variant="outline"
                        className="h-7 rounded-full border-emerald-500/30 px-2 text-xs text-emerald-600 transition-colors duration-200 hover:bg-emerald-500/10 hover:text-emerald-500 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none dark:border-emerald-500/40 dark:text-emerald-400 dark:hover:bg-emerald-500/20"
                      >
                        {item.actionLoading ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : t("dashboard.approve")}
                      </Button>
                    ) : null}
                    {item.onReject ? (
                      <Button
                        type="button"
                        disabled={item.actionLoading}
                        onClick={item.onReject}
                        size="sm"
                        variant="outline"
                        className="h-7 rounded-full border-destructive/30 px-2 text-xs text-destructive transition-colors duration-200 hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                      >
                        {item.actionLoading ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : t("dashboard.reject")}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-start gap-1">
                <Button asChild variant="ghost" size="icon" className="size-8 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">
                  <Link href={item.href} aria-label={t("dashboard.openItem", { title: item.title })}>
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{emptyLabel}</p>
        )}
      </CardContent>
    </Card>
  );
}

function badgeVariant(tone?: "neutral" | "blue" | "amber" | "red" | "green") {
  if (tone === "red") return "destructive";
  if (tone === "green") return "secondary";
  return "outline";
}

function toneDotClass(tone?: "neutral" | "blue" | "amber" | "red" | "green") {
  if (tone === "red") return "bg-rose-500";
  if (tone === "amber") return "bg-amber-400";
  if (tone === "green") return "bg-emerald-500";
  if (tone === "blue") return "bg-blue-500";
  return "bg-muted-foreground/40";
}
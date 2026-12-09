"use client";

import Link from "next/link";
import { Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export type DashboardActivityItem = {
  id: string;
  title: string;
  description: string;
  timestamp?: string | null;
  href?: string;
};

export function DashboardActivityFeed({
  title,
  description,
  items,
  emptyLabel,
  loading = false,
}: {
  title: string;
  description: string;
  items: DashboardActivityItem[];
  emptyLabel: string;
  loading?: boolean;
}) {
  return (
    <Card className="min-w-0 rounded-2xl border-border/60 shadow-xs">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Clock3 className="size-4" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 p-3 pt-0" aria-busy={loading}>
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-lg border border-border/60 p-3 shadow-2xs">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="mt-2 h-3 w-full" />
            </div>
          ))
        ) : items.length ? (
          items.slice(0, 6).map((item) => {
            const content = (
              <div className="rounded-lg border border-border/60 bg-background p-3 shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 hover:border-muted-foreground/30 hover:bg-muted/40 hover:shadow-xs motion-reduce:transform-none">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-medium">{item.title}</p>
                  {item.timestamp ? <Badge variant="outline" className="text-xs font-medium">{formatDateTime(item.timestamp)}</Badge> : null}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>
              </div>
            );

            return item.href ? (
              <Link key={item.id} href={item.href} className="block focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                {content}
              </Link>
            ) : (
              <div key={item.id}>{content}</div>
            );
          })
        ) : (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{emptyLabel}</p>
        )}
      </CardContent>
    </Card>
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
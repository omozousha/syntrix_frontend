"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslate } from "@/lib/use-locale";
import { Cell, Pie, PieChart } from "recharts";

export type DashboardChartDatum = {
  label: string;
  value: number;
  color?: string;
  href?: string;
};

const DEFAULT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-1)", "var(--chart-2)"];

export function DashboardDonutChartCard({
  title,
  description,
  data,
  emptyLabel,
  loading = false,
}: {
  title: string;
  description: string;
  data: DashboardChartDatum[];
  emptyLabel: string;
  loading?: boolean;
}) {
  const router = useRouter();
  const { t } = useTranslate();
  const normalized = normalizeData(data);
  const total = normalized.reduce((sum, item) => sum + item.value, 0);

  const chartConfig: ChartConfig = {};
  normalized.forEach((item) => {
    chartConfig[item.label] = { label: item.label, color: item.color };
  });

  const handleClick = useCallback(
    (_: unknown, index: number) => {
      const target = normalized[index];
      if (target?.href) router.push(target.href);
    },
    [normalized, router],
  );

  return (
    <Card className="flex min-w-0 flex-col rounded-2xl border-border/60 shadow-xs">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="text-base font-semibold tracking-tight">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid min-w-0 flex-1 grid-cols-1 gap-3 p-3 pt-0 sm:grid-cols-[132px_minmax(0,1fr)]">
        {loading ? (
          <>
            <Skeleton className="size-28 rounded-full" />
            <ChartLegendSkeleton />
          </>
        ) : total ? (
          <>
            <div className="relative mx-auto size-28 shrink-0 self-start">
              <ChartContainer
                config={chartConfig}
                className="size-28"
                initialDimension={{ width: 112, height: 112 }}
              >
                <PieChart>
                  <Pie
                    data={normalized}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={55}
                    paddingAngle={2}
                    dataKey="value"
                    onClick={handleClick}
                    style={{ cursor: normalized.some((d) => d.href) ? "pointer" : "default" }}
                  >
                    {normalized.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold leading-none tabular-nums">{total}</span>
                <span className="text-xs text-muted-foreground">{t("dashboard.chart.total")}</span>
              </div>
            </div>
            <ChartLegend data={normalized} total={total} />
          </>
        ) : (
          <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground sm:col-span-2">{emptyLabel}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardBarChartCard({
  title,
  description,
  data,
  emptyLabel,
  loading = false,
  maxItems = 8,
}: {
  title: string;
  description: string;
  data: DashboardChartDatum[];
  emptyLabel: string;
  loading?: boolean;
  maxItems?: number;
}) {
  const router = useRouter();
  const normalized = normalizeData(data).slice(0, maxItems);
  const maxValue = Math.max(...normalized.map((item) => item.value), 0);

  return (
    <Card className="flex min-w-0 flex-col rounded-2xl border-border/60 shadow-xs">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="text-base font-semibold tracking-tight">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2.5 p-3 pt-0">
        {loading ? (
          <ChartLegendSkeleton />
        ) : normalized.length && maxValue ? (
          normalized.map((item, index) => {
            const color = item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length];
            const percent = Math.max((item.value / maxValue) * 100, 4);
            return (
              <div
                key={item.label}
                className={`flex flex-1 flex-col justify-center gap-1 ${item.href ? "cursor-pointer hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" : ""}`}
                onClick={() => item.href && router.push(item.href)}
                role={item.href ? "button" : undefined}
                tabIndex={item.href ? 0 : undefined}
                style={{ cursor: item.href ? "pointer" : "default" }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`truncate font-medium ${item.href ? "text-primary underline-offset-2 hover:underline" : ""}`}>{item.label}</span>
                  <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{item.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary touch-manipulation" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })
        ) : (
          <p className="flex flex-1 items-center justify-center rounded-md border border-dashed p-3 text-sm text-muted-foreground">{emptyLabel}</p>
        )}
      </CardContent>
    </Card>
  );
}

function ChartLegend({ data, total }: { data: DashboardChartDatum[]; total: number }) {
  const router = useRouter();
  return (
    <div className="flex h-full flex-col justify-between gap-1.5">
      {data.map((item, index) => {
        const color = item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length];
        const percent = total ? Math.round((item.value / total) * 100) : 0;
        return (
          <div
            key={item.label}
            className={`flex min-h-7 items-center justify-between gap-2 rounded-md border bg-background px-2 py-1 text-xs ${item.href ? "cursor-pointer hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" : ""}`}
            onClick={() => item.href && router.push(item.href)}
            role={item.href ? "button" : undefined}
            tabIndex={item.href ? 0 : undefined}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              {item.href ? (
                <Link
                  href={item.href}
                  className="truncate text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  onClick={() => {}}
                >
                  {item.label}
                </Link>
              ) : (
                <span className="truncate">{item.label}</span>
              )}
            </div>
            <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{item.value} ({percent}%)</span>
          </div>
        );
      })}
    </div>
  );
}

function ChartLegendSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-7 w-full" />
      <Skeleton className="h-7 w-full" />
      <Skeleton className="h-3 w-3/4" />
    </div>
  );
}

function normalizeData(data: DashboardChartDatum[]) {
  return data
    .filter((item) => item.value > 0)
    .map((item, index) => ({
      ...item,
      color: item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
    }));
}
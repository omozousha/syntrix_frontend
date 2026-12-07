"use client";

import Link from "next/link";
import { ArrowUpRight, Cable, Database, MapPin, Network, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslate } from "@/lib/use-locale";
import { type MessageKey } from "@/lib/locales";
import { buildRegionCardDisplay } from "@/lib/display-adapters/asset-overview-display-adapter";

export type RegionItem = {
  id: string;
  region_name?: string | null;
  region_id?: string | null;
};

export type RegionCoreSummary = {
  pops: number;
  routeDistanceMeters: number;
  cableDevices: number;
  devices: number;
  customers?: number;
  popLatestUpdatedAt: string | null;
  deviceLatestUpdatedAt: string | null;
};

export function RegionCard({
  region,
  summary,
  loading,
  onOpen,
  formatDateTime,
  formatKilometers,
  latestDate,
}: {
  region: RegionItem;
  summary?: RegionCoreSummary;
  loading: boolean;
  onOpen: () => void;
  formatDateTime: (value?: string | null) => string;
  formatKilometers: (valueMeters: number) => string;
  latestDate: (...values: Array<string | null | undefined>) => string | null;
}) {
  const { t } = useTranslate();
  const display = buildRegionCardDisplay(region);
  const regionLastUpdated = latestDate(summary?.popLatestUpdatedAt, summary?.deviceLatestUpdatedAt);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={display.name}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      className="group/btn block w-full cursor-pointer rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="flex flex-col rounded-2xl border border-border/60 bg-card shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none group-hover/btn:border-primary/45 group-hover/btn:bg-muted/15 group-hover/btn:shadow-xs active:scale-[0.98]">
        <CardHeader className="space-y-1 px-3.5 pb-1.5 pt-3.5">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <CardTitle className="min-w-0 truncate text-sm font-semibold tracking-tight" title={display.name}>
              {display.name}
            </CardTitle>
            {display.code ? (
              <Badge variant="outline" className="max-w-36 shrink-0 truncate rounded-md text-xs font-medium text-muted-foreground bg-muted/30" title={display.code}>
                {display.code}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">{t("regionCard.lastUpdatePrefix")} {loading ? t("regionCard.loading") : formatDateTime(regionLastUpdated)}</p>
        </CardHeader>

        <CardContent className="grid flex-1 grid-cols-2 gap-x-3 px-3.5 py-1">
          <Metric icon={MapPin} labelKey="regionCard.metric.pop" value={loading ? undefined : String(summary?.pops ?? 0)} />
          <Metric icon={Database} labelKey="regionCard.metric.device" value={loading ? undefined : String(summary?.devices ?? 0)} />
          <Metric icon={Network} labelKey="regionCard.metric.route" value={loading ? undefined : formatKilometers(summary?.routeDistanceMeters ?? 0)} />
          <Metric icon={Cable} labelKey="regionCard.metric.cableOnRoute" value={loading ? undefined : String(summary?.cableDevices ?? 0)} />
          <div className="col-span-2">
            <Metric icon={Users} labelKey="regionCard.metric.customer" value={loading ? undefined : String(summary?.customers ?? 0)} />
          </div>
        </CardContent>

        <CardFooter className="px-3.5 pb-3.5 pt-1">
          <Link
            href={`/data-management/list/pop?region_id=${encodeURIComponent(region.id)}`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="flex h-8 w-full items-center justify-between rounded-full border border-border/60 bg-background px-3 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none hover:bg-muted active:scale-[0.98]"
          >
            {t("regionCard.listPop")}
            <ArrowUpRight className="size-4 text-muted-foreground group-hover/btn:text-foreground group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform duration-200" />
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

function Metric({ icon: Icon, labelKey, value }: { icon: typeof MapPin; labelKey: MessageKey; value?: string }) {
  const { t } = useTranslate();
  const isEmpty = value !== undefined && Number(String(value).replace(/[^\d.]/g, "")) === 0;
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border/40 py-1 last:border-b-0">
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5 shrink-0 text-muted-foreground/80" />
        <span className="truncate">{t(labelKey)}</span>
      </span>
      {value === undefined ? (
        <Skeleton className="h-3.5 w-8 shrink-0 rounded" />
      ) : (
        <span className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${isEmpty ? "text-muted-foreground/60" : "text-foreground"}`}>
          {value}
        </span>
      )}
    </div>
  );
}

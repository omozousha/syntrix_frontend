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
    <button type="button" className="group/btn block w-full rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onClick={onOpen}>
      <Card className="flex min-h-52 flex-col rounded-2xl border border-border/60 bg-card shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none group-hover/btn:border-primary/45 group-hover/btn:bg-muted/15 group-hover/btn:shadow-xs active:scale-[0.98]">
        <CardHeader className="space-y-1.5 px-4 pb-2 pt-4">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <CardTitle className="min-w-0 truncate text-base font-semibold tracking-tight" title={display.name}>
              {display.name}
            </CardTitle>
            {display.code ? (
              <Badge variant="outline" className="max-w-36 shrink-0 truncate rounded-md text-xs font-medium text-muted-foreground bg-muted/30" title={display.code}>
                {display.code}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs font-medium text-muted-foreground">{t("regionCard.lastUpdatePrefix")} {loading ? t("regionCard.loading") : formatDateTime(regionLastUpdated)}</p>
        </CardHeader>

        <CardContent className="grid flex-1 grid-cols-2 gap-2.5 px-4 py-2">
          <Metric icon={MapPin} labelKey="regionCard.metric.pop" value={loading ? undefined : String(summary?.pops ?? 0)} />
          <Metric icon={Database} labelKey="regionCard.metric.device" value={loading ? undefined : String(summary?.devices ?? 0)} />
          <Metric icon={Network} labelKey="regionCard.metric.route" value={loading ? undefined : formatKilometers(summary?.routeDistanceMeters ?? 0)} />
          <Metric icon={Cable} labelKey="regionCard.metric.cableOnRoute" value={loading ? undefined : String(summary?.cableDevices ?? 0)} />
          <div className="col-span-2">
            <Metric icon={Users} labelKey="regionCard.metric.customer" value={loading ? undefined : String(summary?.customers ?? 0)} />
          </div>
        </CardContent>

        <CardFooter className="px-4 pb-4 pt-2">
          <Link
            href={`/data-management/list/pop?region_id=${encodeURIComponent(region.id)}`}
            onClick={(e) => e.stopPropagation()}
            className="flex h-9 w-full items-center justify-between rounded-full border border-border/60 bg-background px-3 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none hover:bg-muted active:scale-[0.98]"
          >
            {t("regionCard.listPop")}
            <ArrowUpRight className="size-4 text-muted-foreground group-hover/btn:text-foreground group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform duration-200" />
          </Link>
        </CardFooter>
      </Card>
    </button>
  );
}

function Metric({ icon: Icon, labelKey, value }: { icon: typeof MapPin; labelKey: MessageKey; value?: string }) {
  const { t } = useTranslate();
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border/60 bg-muted/5 px-2.5 py-2 transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none group-hover/btn:border-border/80 group-hover/btn:bg-background">
      <Icon className="size-4 shrink-0 text-muted-foreground/80" />
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">{t(labelKey)}</p>
        {value === undefined ? (
          <Skeleton className="mt-1.5 h-4 w-12 rounded" />
        ) : (
          <p className="truncate text-sm font-bold font-mono tabular-nums leading-tight mt-0.5">{value}</p>
        )}
      </div>
    </div>
  );
}

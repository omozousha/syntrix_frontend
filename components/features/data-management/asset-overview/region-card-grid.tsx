"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { OperationalState } from "@/components/operational-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DataCategory } from "@/lib/data-management-config";
import { useTranslate } from "@/lib/use-locale";
import { RegionCard, type RegionCoreSummary, type RegionItem } from "./region-card";
import { RegionInventoryDialog, type DeviceTypeOption } from "./region-inventory-dialog";

export function RegionCardGrid({
  regions,
  allRegionsCount,
  assetCategories,
  token,
  regionSummaryCache,
  regionSummaryLoadingIds,
  searchRegion,
  safeRegionPage,
  totalRegionPages,
  onSearchRegionChange,
  onPrevPage,
  onNextPage,
  formatDateTime,
  formatKilometers,
  latestDate,
}: {
  regions: RegionItem[];
  allRegionsCount: number;
  assetCategories: DataCategory[];
  token: string;
  regionSummaryCache: Record<string, RegionCoreSummary>;
  regionSummaryLoadingIds: Set<string>;
  searchRegion: string;
  safeRegionPage: number;
  totalRegionPages: number;
  onSearchRegionChange: (value: string) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  formatDateTime: (value?: string | null) => string;
  formatKilometers: (valueMeters: number) => string;
  latestDate: (...values: Array<string | null | undefined>) => string | null;
}) {
  const [selectedRegion, setSelectedRegion] = useState<RegionItem | null>(null);
  const { t } = useTranslate();
  const deviceTypes = useMemo<DeviceTypeOption[]>(
    () =>
      assetCategories
        .filter((category) => category.resource === "devices" && category.deviceTypeKey)
        .map((category) => ({ value: category.deviceTypeKey || "", label: category.label })),
    [assetCategories],
  );

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("regionGrid.title")}</h3>
          <p className="mt-0.5 text-xs font-medium text-muted-foreground">
            {t("regionGrid.showingPrefix")} <span className="font-mono font-semibold tabular-nums text-foreground">{regions.length}</span> {t("regionGrid.showingMid")} <span className="font-mono tabular-nums">{allRegionsCount}</span> {t("regionGrid.showingSuffix")}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
          <Input
            value={searchRegion}
            onChange={(event) => onSearchRegionChange(event.target.value)}
            placeholder={t("regionGrid.searchPlaceholder")}
            className="h-9 rounded-full border-border/60 bg-card pl-9 pr-4 text-xs shadow-2xs"
          />
        </div>
      </div>

      {regions.length === 0 ? (
        <OperationalState
          title={allRegionsCount === 0 ? t("regionGrid.emptyTitle") : t("regionGrid.notFoundTitle")}
          description={allRegionsCount === 0 ? t("regionGrid.emptyDescription") : t("regionGrid.notFoundDescription")}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {regions.map((region) => {
              const summary = regionSummaryCache[region.id];
              return (
                <RegionCard
                  key={region.id}
                  region={region}
                  summary={summary}
                  loading={!summary || regionSummaryLoadingIds.has(region.id)}
                  onOpen={() => setSelectedRegion(region)}
                  formatDateTime={formatDateTime}
                  formatKilometers={formatKilometers}
                  latestDate={latestDate}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
            <span className="text-xs text-muted-foreground">
              {t("regionGrid.pagePrefix")} <span className="font-mono font-medium text-foreground">{safeRegionPage}</span> {t("regionGrid.showingMid")} {totalRegionPages}
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onPrevPage} disabled={safeRegionPage <= 1} className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">{t("regionGrid.prev")}</Button>
              <Button type="button" variant="outline" size="sm" onClick={onNextPage} disabled={safeRegionPage >= totalRegionPages} className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">{t("regionGrid.next")}</Button>
            </div>
          </div>
        </>
      )}

      <RegionInventoryDialog
        key={selectedRegion?.id || "no-region"}
        open={Boolean(selectedRegion)}
        region={selectedRegion}
        token={token}
        deviceTypes={deviceTypes}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedRegion(null);
        }}
      />
    </section>
  );
}

"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { ChevronDown } from "lucide-react";
import { useTranslate } from "@/lib/use-locale";

type MapStatusDockProps = {
  activeDevicesCount: number;
  activeRoutesCount: number;
  activeConnectionsCount: number;
  osrmStatus?: "ready" | "loading" | "error";
  cursorCoords?: { lat: number; lng: number } | null;
  onHide?: () => void;
};

export function MapStatusDock({
  activeDevicesCount,
  activeRoutesCount,
  activeConnectionsCount,
  osrmStatus = "ready",
  cursorCoords,
  onHide,
}: MapStatusDockProps) {
  const { t } = useTranslate();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-card/90 px-3 py-2 text-xs shadow-2xs">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs font-medium text-muted-foreground">
          {t("mapStatusDock.activeLayer")}
        </span>
        <div className="flex items-center gap-2 font-mono tabular-nums text-[10px]">
          <Badge variant="outline" className="h-5 rounded-full px-2 text-[10px]">
            {t("mapStatusDock.deviceCount", { count: activeDevicesCount })}
          </Badge>
          <Badge variant="outline" className="h-5 rounded-full px-2 text-[10px]">
            {t("mapStatusDock.routeCount", { count: activeRoutesCount })}
          </Badge>
          <Badge variant="outline" className="h-5 rounded-full px-2 text-[10px]">
            {t("mapStatusDock.connectionCount", { count: activeConnectionsCount })}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {cursorCoords && (
          <div className="hidden items-center gap-1.5 font-mono text-[10px] tabular-nums text-muted-foreground sm:flex">
            <span>LNG: {cursorCoords.lng.toFixed(5)}</span>
            <span>LAT: {cursorCoords.lat.toFixed(5)}</span>
          </div>
        )}

        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          <span className="text-muted-foreground">{t("mapStatusDock.osrmEngine")}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {osrmStatus === "ready" ? t("mapStatusDock.osrmReady") : osrmStatus === "loading" ? t("mapStatusDock.osrmCalculating") : t("mapStatusDock.osrmError")}
          </span>
        </div>

        {onHide && (
          <button
            type="button"
            onClick={onHide}
            title={t("mapStatusDock.hide")}
            aria-label={t("mapStatusDock.hide")}
            className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none hover:bg-muted/50 hover:text-foreground active:scale-[0.95]"
          >
            <ChevronDown className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

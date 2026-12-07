"use client";

import * as React from "react";
import Link from "next/link";
import {
  X,
  Copy,
  Check,
  ExternalLink,
  Navigation,
  MapPin,
  Radio,
  Scale,
  Minus,
  Maximize2,
  Route,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useTranslate, type TFn } from "@/lib/use-locale";
import type { MapDevice } from "@/components/features/maps/topology-map-canvas";

export type MapFilterOptionRow = Record<string, unknown> & {
  id?: string | null;
  region_id?: string | null;
};

export type MapDeviceInspectorDrawerProps = {
  isOpen: boolean;
  devices: MapDevice[];
  onClose: () => void;
  onRemoveDevice: (id: string) => void;
  regions: MapFilterOptionRow[];
  pops: MapFilterOptionRow[];
  onSetNavigationDestination?: (device: MapDevice) => void;
  onConnectDevicesRoute?: (origin: MapDevice, destination: MapDevice) => void;
  isSidebarOpen?: boolean;
};

function textValue(value: unknown): string {
  if (value == null) return "";
  const text = String(value).trim();
  return text && text !== "-" ? text : "";
}

function findReferenceLabel(
  rows: MapFilterOptionRow[],
  id: unknown,
  fields: string[],
  fallback: string,
): string {
  if (id == null) return "-";
  const target = String(id);
  const match = rows.find((row) => String(row.id) === target);
  if (!match) return target || fallback;
  const values = fields.map((field) => textValue(match[field])).filter(Boolean);
  if (!values.length) return target || fallback;
  return values[0];
}

function getGoogleMapsUrl(lat?: number | string | null, lng?: number | string | null): string | null {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${nLat.toFixed(6)},${nLng.toFixed(6)}`;
}

function renderPortUtilization(
  t: TFn,
  totalPorts?: number | null,
  usedPorts?: number | null,
  splitterRatio?: string | null,
) {
  const total = Number(totalPorts);
  const used = Number(usedPorts);
  const hasTotal = Number.isFinite(total) && total > 0;
  const hasUsed = Number.isFinite(used) && used >= 0;

  if (!hasTotal) {
    return (
      <div className="flex items-center justify-between text-[9px] font-mono">
        <span className="text-muted-foreground">Splitter:</span>
        <strong className="text-foreground">{splitterRatio || "-"}</strong>
      </div>
    );
  }

  const effectiveUsed = hasUsed ? Math.min(used, total) : 0;
  const percent = Math.round((effectiveUsed / total) * 100);
  const available = total - effectiveUsed;

  const barColor =
    percent >= 90
      ? "bg-rose-500"
      : percent >= 70
        ? "bg-amber-500"
        : "bg-emerald-500";

  return (
    <div className="space-y-1 w-full">
      <div className="flex items-center justify-between text-[9px] font-mono">
        <span className="text-muted-foreground">
          {hasUsed ? `${effectiveUsed}/${total} Port (${percent}%)` : `${total} Port`}
        </span>
        <span className={cn("font-bold", available === 0 ? "text-rose-500" : "text-emerald-500")}>
          {hasUsed ? `${available} ${t("mapInspector.available")}` : splitterRatio || ""}
        </span>
      </div>
      {hasUsed && (
        <div className="h-1.5 w-full rounded-full bg-muted/60 overflow-hidden border border-border/40">
          <div
            className={cn("h-full rounded-full transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none", barColor)}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function MapDeviceInspectorDrawer({
  isOpen,
  devices,
  onClose,
  onRemoveDevice,
  regions,
  pops,
  onSetNavigationDestination,
  onConnectDevicesRoute,
  isSidebarOpen = false,
}: MapDeviceInspectorDrawerProps) {
  const { t } = useTranslate();
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [isMinimized, setIsMinimized] = React.useState(false);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  if (!isOpen || devices.length === 0) {
    return null;
  }

  const isCompareMode = devices.length > 1;

  const getStatusColor = (status?: string | null) => {
    if (status === "validated") return "text-emerald-500 border-emerald-500/30 bg-emerald-500/10";
    if (status === "impacted") return "text-rose-500 border-rose-500/30 bg-rose-500/10";
    return "text-amber-500 border-amber-500/30 bg-amber-500/10";
  };

  // Minimized floating pill bar (bottom, avoiding open sidebar)
  if (isMinimized) {
    return (
      <div
        className={cn(
          "absolute bottom-4 z-30 pointer-events-auto transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none",
          isSidebarOpen ? "hidden sm:flex sm:left-[362px]" : "left-1/2 -translate-x-1/2",
        )}
      >
        <div className="rounded-full border border-border/40 bg-background/90 p-1 shadow-xl">
          <div className="flex items-center gap-2 rounded-full border border-border/60 bg-card/95 px-3 py-1.5 shadow-xs">
            {isCompareMode ? (
              <Scale className="size-3.5 text-primary" />
            ) : (
              <Radio className="size-3.5 text-primary animate-pulse" />
            )}
            <span className="text-xs font-medium text-foreground">
              {isCompareMode ? t("mapInspector.compareCount", { count: devices.length }) : devices[0].device_name || t("mapInspector.inspectorFallback")}
            </span>

            <div className="h-3 w-px bg-border/60 mx-1" />

            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              title={t("mapInspector.openPanel")}
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <Maximize2 className="size-3" />
              <span>{t("mapInspector.open")}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              title={t("mapInspector.close")}
              className="size-5 flex items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ponytail: dock width fixed to h-[350px] bottom dock; multi-device card carousel scrolls horizontally up to 4 devices.
  const dev1 = devices[0];
  const dev2 = devices[1];

  const isSamePop = dev2 && dev1.pop_id && dev1.pop_id === dev2.pop_id;
  const isSameRegion = dev2 && dev1.region_id && dev1.region_id === dev2.region_id;

  return (
    <aside
      role="complementary"
      aria-label={isCompareMode ? t("mapInspector.compareAria") : t("mapInspector.inspectorAria")}
      className={cn(
        "absolute bottom-3 right-3 z-30 flex flex-col h-[350px] max-h-[46vh] pointer-events-auto transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none",
        isSidebarOpen ? "hidden sm:flex sm:left-[362px]" : "flex left-3",
        "animate-in fade-in slide-in-from-bottom-8",
      )}
    >
      <div className="flex flex-col h-full w-full rounded-2xl border border-border/60 bg-card/95 p-3 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 mb-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex size-7 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-primary shrink-0">
                {isCompareMode ? <Scale className="size-3.5" /> : <Radio className="size-3.5" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[9px] text-muted-foreground block truncate">
                    {isCompareMode ? t("mapInspector.compare") : t("mapInspector.inspector")}
                  </span>
                  <Badge variant="outline" className="h-4 rounded-full px-1.5 font-mono text-[8px] font-bold border-primary/30 bg-primary/10 text-primary">
                    {devices.length} {t("mapInspector.devices")}
                  </Badge>
                </div>
                <p className="font-semibold text-xs text-foreground truncate">
                  {isCompareMode
                    ? t("mapInspector.compareDesc")
                    : dev1?.device_name || dev1?.device_id || t("mapInspector.detailFallback")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                title={t("mapInspector.minimize")}
                className="size-7 flex items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors active:translate-y-px"
              >
                <Minus className="size-3.5" />
              </button>

              <button
                type="button"
                onClick={onClose}
                title={t("mapInspector.close")}
                className="size-7 flex items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-colors active:translate-y-px"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom Dock Body */}
          <div className="flex-1 min-h-0 flex flex-row gap-3 overflow-hidden">
            {/* Left Spatial Relations & Quick Route Panel */}
            <div className="w-[210px] shrink-0 flex flex-col justify-between rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2">
              {isCompareMode ? (
                <>
                  <div className="space-y-2.5">
                    <span className="text-xs font-medium text-muted-foreground block">
                      {t("mapInspector.spatialRelations")}:
                    </span>

                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-muted-foreground">{t("mapInspector.parentPop")}:</span>
                        <span className="font-semibold text-foreground">
                          {isSamePop ? t("mapInspector.same") : t("mapInspector.different")}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-muted-foreground">{t("mapInspector.region")}:</span>
                        <span className="font-semibold text-foreground">
                          {isSameRegion ? t("mapInspector.same") : t("mapInspector.different")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {onConnectDevicesRoute && dev1 && dev2 && (
                      <button
                        type="button"
                        onClick={() => onConnectDevicesRoute(dev1, dev2)}
                        className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-primary/20 py-2 text-xs font-medium text-primary hover:bg-primary/30 active:scale-[0.98] transition-colors shadow-xs"
                        title={t("mapInspector.routeBetween")}
                      >
                        <Route className="size-3.5" />
                        <span>{t("mapInspector.routeBtn")}</span>
                      </button>
                    )}

                    <p className="font-mono text-[8px] text-muted-foreground text-center">
                      {t("mapInspector.shiftAddTip")}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <span className="text-xs font-medium text-muted-foreground block">
                      {t("mapInspector.selectionInfo")}:
                    </span>

                    <div className="rounded-lg border border-primary/20 bg-background/50 p-2 space-y-1">
                      <span className="text-muted-foreground block font-bold">
                        Multi-Select
                      </span>
                      <p className="text-[10px] text-muted-foreground leading-snug">
                        {t("mapInspector.multiSelectLead")} <kbd className="px-1 py-0.5 rounded border border-border/60 bg-muted/80 text-[8px] font-mono font-bold text-foreground">Shift</kbd> {t("mapInspector.multiSelectTail")}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {onSetNavigationDestination && dev1 && (
                      <button
                        type="button"
                        onClick={() => onSetNavigationDestination(dev1)}
                        className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-primary/20 py-2 text-xs font-medium text-primary hover:bg-primary/30 active:scale-[0.98] transition-colors shadow-xs"
                        title={t("mapInspector.navigateHere")}
                      >
                        <Navigation className="size-3.5" />
                        <span>{t("mapInspector.routeHere")}</span>
                      </button>
                    )}

                    <p className="font-mono text-[8px] text-muted-foreground text-center">
                      {t("mapInspector.activeInDock", { count: 1 })}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Right Scrollable Device Cards Row */}
            <ScrollArea className="min-w-0 flex-1 pb-1">
              <div className="flex flex-row gap-3 items-stretch">
              {devices.map((device, idx) => {
                const lat = device.latitude != null ? Number(device.latitude) : NaN;
                const lng = device.longitude != null ? Number(device.longitude) : NaN;
                const coordString = Number.isFinite(lat) && Number.isFinite(lng) ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : "-";
                const gmapsUrl = getGoogleMapsUrl(lat, lng);
                const popLabel = findReferenceLabel(pops, device.pop_id, ["pop_name", "pop_code", "pop_id"], "POP");
                const regionLabel = findReferenceLabel(regions, device.region_id, ["region_name", "region_code", "name"], "Region");
                const detailHref = `/data-management/list/${(device.device_type_key || "devices").toLowerCase()}/${device.id}`;

                return (
                  <div
                    key={device.id}
                    className="w-[300px] sm:w-[310px] shrink-0 flex flex-col justify-between rounded-xl border border-border/60 bg-muted/15 p-3 shadow-2xs transition-colors"
                  >
                    {/* Card Header */}
                    <div className="space-y-1.5 border-b border-border/40 pb-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground font-mono text-[9px] font-bold shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-muted-foreground">
                            {device.device_type_key || "DEV"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={cn("inline-flex items-center rounded-full border px-1.5 py-0.2 font-mono text-[7px] font-bold", getStatusColor(device.marker_status))}>
                            {device.marker_status || "Unvalidated"}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveDevice(device.id)}
                            title={t("mapInspector.removeDevice")}
                            className="size-5 flex items-center justify-center rounded-full text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      </div>
                      <h4 className="font-semibold text-xs text-foreground truncate" title={device.device_name || device.device_id || "Device"}>
                        {device.device_name || device.device_id || "Device"}
                      </h4>
                    </div>

                    {/* Attributes Grid */}
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] py-1.5">
                      <div className="rounded-lg border border-border/40 bg-card/60 p-1.5">
                        <span className="text-muted-foreground block mb-0.5">{t("mapInspector.parentPop")}</span>
                        <span className="font-semibold text-foreground block truncate" title={popLabel}>{popLabel}</span>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-card/60 p-1.5">
                        <span className="text-muted-foreground block mb-0.5">Region</span>
                        <span className="font-semibold text-foreground block truncate" title={regionLabel}>{regionLabel}</span>
                      </div>
                      <div className="col-span-2 rounded-lg border border-border/40 bg-card/60 p-1.5">
                        <span className="text-muted-foreground block mb-0.5">{t("mapInspector.portUtil")}</span>
                        {renderPortUtilization(t, device.total_ports, device.used_ports, device.splitter_ratio)}
                      </div>
                      <div className="col-span-2 rounded-lg border border-border/40 bg-card/60 p-1.5">
                        <div className="flex items-center justify-between font-mono text-[8px]">
                          <span className="text-muted-foreground">{coordString}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(`h-coord-${device.id}`, coordString)}
                              className="text-primary hover:underline font-sans"
                            >
                              {copiedKey === `h-coord-${device.id}` ? "✓" : t("mapInspector.copy")}
                            </button>
                            {gmapsUrl && (
                              <a
                                href={gmapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-primary inline-flex items-center gap-0.5"
                                title={t("mapInspector.openGmaps")}
                              >
                                <Globe className="size-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-1.5 border-t border-border/40 flex items-center gap-1.5">
                      <Link
                        href={detailHref}
                        className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-border/60 bg-muted/30 py-1.5 text-xs font-medium text-foreground hover:bg-muted/60 transition-colors active:scale-[0.98]"
                      >
                        <span>{t("mapInspector.detail")}</span>
                        <ExternalLink className="size-2.5 text-muted-foreground" />
                      </Link>
                      {onSetNavigationDestination && (
                        <button
                          type="button"
                          onClick={() => onSetNavigationDestination(device)}
                          title={t("mapInspector.navigateTo")}
                          className="size-7 flex items-center justify-center rounded-lg border border-border/60 bg-muted/20 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors active:translate-y-px shrink-0"
                        >
                          <Navigation className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
        </div>
      </div>
    </aside>
  );
}

// ponytail: single view card aligns with multi-view card size (~310-340px). Dock offsets when sidebar opens (sm:left-[362px], hidden on mobile when sidebar active). Upgrade when multi-dock docking manager introduced.

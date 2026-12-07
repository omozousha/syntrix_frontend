"use client";

import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslate } from "@/lib/use-locale";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { MapDevice } from "@/components/features/maps/topology-map-canvas";

interface LocationDevicePickerCardProps {
  devices: MapDevice[];
  onClose: () => void;
  onSelectDevice: (device: MapDevice, isMulti: boolean) => void;
  inspectDevices: MapDevice[];
}

export function LocationDevicePickerCard({
  devices,
  onClose,
  onSelectDevice,
  inspectDevices,
}: LocationDevicePickerCardProps) {
  const { t } = useTranslate();
  const firstLat = devices[0]?.latitude != null ? Number(devices[0].latitude) : NaN;
  const firstLng = devices[0]?.longitude != null ? Number(devices[0].longitude) : NaN;
  const coordText =
    Number.isFinite(firstLat) && Number.isFinite(firstLng)
      ? `${firstLat.toFixed(6)}, ${firstLng.toFixed(6)}`
      : "-";

  return (
    <div
      role="dialog"
      aria-label={t("mapPicker.groupedDevicesAria")}
      className="absolute left-1/2 top-16 z-30 -translate-x-1/2 w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-border/60 bg-card/95 p-3 shadow-xl transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none animate-in fade-in zoom-in-95"
    >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-2 pb-2 border-b border-border/40">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="inline-block size-2 rounded-full bg-primary animate-pulse" />
              <p className="font-mono text-xs font-medium text-muted-foreground">
                {t("mapPicker.groupedDevices")}
              </p>
            </div>
            <h4 className="font-semibold text-xs text-foreground">
              {devices.length} {t("mapPicker.devicesAtSameLocation")}
            </h4>
            <p className="font-mono text-[10px] tabular-nums text-muted-foreground mt-0.5">
              📍 {coordText}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 size-5 flex items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors active:scale-95"
            title={t("mapPicker.close")}
            aria-label={t("mapPicker.closePicker")}
          >
            <X className="size-3" />
          </button>
        </div>

        {/* Device List */}
        <ScrollArea className="scroll-area-block max-h-56 pr-0.5 [&>[data-slot=scroll-area-viewport]]:max-h-56">
          <div className="space-y-1.5">
          {devices.map((device) => {
            const isSelected = inspectDevices.some((d) => d.id === device.id);
            return (
              <button
                key={device.id}
                type="button"
                onClick={(e) => {
                  onSelectDevice(device, Boolean(e.shiftKey));
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none active:scale-[0.98]",
                  isSelected
                    ? "border-primary/50 bg-primary/10 text-primary shadow-2xs"
                    : "border-border/50 bg-muted/10 text-foreground hover:bg-muted/30 hover:border-border/80",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-xs leading-snug">
                    {device.device_name || device.device_id || "Device"}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {device.device_type_key || "DEVICE"}
                    </span>
                    {device.marker_status && (
                      <span className="text-xs font-medium text-muted-foreground">
                        • {device.marker_status}
                      </span>
                    )}
                  </div>
                </div>

                {isSelected ? (
                  <span className="shrink-0 rounded-full bg-primary/20 border border-primary/40 px-1.5 py-0.5 font-mono text-[8px] font-semibold text-primary">
                    {t("mapPicker.selected")}
                  </span>
                ) : (
                  <span className="shrink-0 font-mono text-[9px] text-muted-foreground opacity-60">
                    {t("mapPicker.click")}
                  </span>
                )}
              </button>
            );
          })}
          </div>
        </ScrollArea>

      {/* Tip */}
      <p className="mt-2.5 pt-2 border-t border-border/40 font-mono text-[9px] text-muted-foreground text-center">
        💡 {t("mapPicker.shiftTip")} <kbd className="rounded border border-border/60 bg-muted px-1 py-0.5 text-[8px] font-semibold">Shift + Klik</kbd> {t("mapPicker.shiftTipTail")}
      </p>
    </div>
  );
}

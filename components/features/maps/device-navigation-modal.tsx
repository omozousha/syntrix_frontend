"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Navigation, MapPin, ExternalLink, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useOsrmRouting } from "@/hooks/use-osrm-routing";
import { useTranslate } from "@/lib/use-locale";
import type { OsgmRouteResult } from "@/lib/api";

import { MapContainer, Marker, Polyline, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEVICE_PIN_ICON = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#0EA5E9;border:3px solid white;box-shadow:0 2px 5px rgba(0,0,0,0.4)"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const ORIGIN_PIN_ICON = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#22C55E;border:3px solid white;box-shadow:0 2px 5px rgba(0,0,0,0.4)"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

type DeviceNavigationModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  token: string;
  deviceId: string;
  deviceName?: string | null;
  deviceLat: number;
  deviceLng: number;
};

export function DeviceNavigationModal({
  open,
  onOpenChange,
  token,
  deviceId,
  deviceName,
  deviceLat,
  deviceLng,
}: DeviceNavigationModalProps) {
  const { t } = useTranslate();
  const destinationName = deviceName || t("mapNav.destinationFallback");
  const {
    origin,
    setOriginFromGps,
    gpsLoading,
    route,
    loading: isRouteLoading,
    error: routeError,
    calculateRoute,
    clearRoute,
    setDestination,
  } = useOsrmRouting(token);

  // Set the destination to this device on mount
  React.useEffect(() => {
    if (open) {
      setDestination({
        id: deviceId,
        name: destinationName,
        latitude: deviceLat,
        longitude: deviceLng,
        type: "device",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deviceId, deviceLat, deviceLng]);

  const deviceNode = React.useMemo(
    () => [{ id: deviceId, latitude: deviceLat, longitude: deviceLng }],
    [deviceId, deviceLat, deviceLng],
  );

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${deviceLat},${deviceLng}`;
  const wazeUrl = `https://waze.com/ul?ll=${deviceLat},${deviceLng}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Navigation className="size-5 text-primary" />
            {t("mapNav.title", { name: deviceName || t("mapNav.deviceFallback") })}
          </DialogTitle>
          <DialogDescription>
            {t("mapNav.description")}
          </DialogDescription>
        </DialogHeader>

        {/* Peta Mini Leaflet OpenStreetMap (CartoDB Dark Matter) */}
        <div className="h-56 w-full overflow-hidden rounded-xl border border-border/60 bg-[#0f172a] relative">
          <MapContainer
            center={[deviceLat, deviceLng]}
            zoom={14}
            scrollWheelZoom={false}
            style={{ height: "100%", width: "100%", background: "#0f172a" }}
            attributionControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            />
            <Marker position={[deviceLat, deviceLng]} icon={DEVICE_PIN_ICON} />
            {origin ? (
              <Marker position={[origin.latitude, origin.longitude]} icon={ORIGIN_PIN_ICON} />
            ) : null}
            {route?.geometry?.coordinates?.length ? (
              <Polyline
                positions={route.geometry.coordinates.map((c) => [c[1], c[0]])}
                pathOptions={{ color: "#3B82F6", weight: 4, opacity: 0.8 }}
              />
            ) : null}
          </MapContainer>
        </div>

        {/* Action Row */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* GPS + Calculate */}
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full font-mono text-xs font-medium"
                onClick={setOriginFromGps}
                disabled={gpsLoading}
              >
                {gpsLoading ? <Loader2 className="mr-1 size-3 animate-spin" /> : <MapPin className="mr-1 size-3 text-primary" />}
                {origin ? t("mapNav.updateGps") : t("mapNav.useMyGps")}
              </Button>
              {origin && (
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  {origin.latitude.toFixed(5)}, {origin.longitude.toFixed(5)}
                </span>
              )}
            </div>
            <Button
              type="button"
              disabled={!origin || isRouteLoading}
              onClick={calculateRoute}
              className="w-full rounded-full font-mono text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
            >
              {isRouteLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Navigation className="mr-2 size-4" />}
              {t("mapNav.calculateRoute")}
            </Button>
          </div>

          {/* Native Maps Links */}
          <div className="flex flex-1 flex-col gap-2">
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border/60 px-4 font-mono text-xs font-medium hover:bg-muted active:scale-[0.98]"
            >
              <ExternalLink className="size-3.5 text-blue-500" />
              Google Maps
            </a>
            <a
              href={wazeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border/60 px-4 font-mono text-xs font-medium hover:bg-muted active:scale-[0.98]"
            >
              <ExternalLink className="size-3.5 text-cyan-500" />
              Waze
            </a>
          </div>
        </div>

        {/* Route Result */}
        {routeError && (
          <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">
            {routeError}
          </p>
        )}
        {route && (
          <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
            <div className="flex items-center gap-6 font-mono tabular-nums">
              <div className="text-center">
                <span className="text-xs font-medium text-muted-foreground block">{t("mapNav.distance")}</span>
                <span className="text-base font-semibold text-primary">{route.distance_km} km</span>
              </div>
              <div className="text-center">
                <span className="text-xs font-medium text-muted-foreground block">{t("mapNav.eta")}</span>
                <span className="text-base font-semibold text-emerald-600">{route.duration_minutes} min</span>
              </div>
              <div className="text-center">
                <span className="text-xs font-medium text-muted-foreground block">{t("mapNav.steps")}</span>
                <span className="text-base font-semibold">{route.steps.length}</span>
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={clearRoute} className="rounded-full" title={t("mapNav.resetRoute")}>
              <RotateCcw className="size-4" />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

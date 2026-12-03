"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Server, Plus, Unlink, ExternalLink, GripVertical, MoreVertical, Pencil, RotateCcw, Trash2, PanelRightClose, PanelRightOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deviceTypeKeyToSlug } from "@/lib/data-management-config";
import { useTranslate } from "@/lib/use-locale";
import type { DeviceToMount, RackOption } from "./pop-rack-mount-modal";

type PopRackElevationCanvasProps = {
  racks: RackOption[];
  selectedRackId: string;
  mountedDevices: DeviceToMount[];
  onSelectRackId: (id: string) => void;
  onCreateNewRack: () => void;
  onEditRack?: (rack: RackOption) => void;
  onResetRack?: (rackId: string) => Promise<void>;
  onDeleteRack?: (rackId: string) => Promise<void>;
  onMountDevice: (deviceId: string, rackId: string, uPosition: number, uHeight: number) => Promise<void>;
  onUnmountDevice: (deviceId: string) => Promise<void>;
  onEmptySlotClick: (u: number) => void;
  showUnmountedTray?: boolean;
  unmountedCount?: number;
  onToggleUnmountedTray?: () => void;
};

function getDeviceTypeBadgeStyle(typeKey: string) {
  const k = (typeKey || "").toUpperCase();
  if (k === "OLT") return "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400";
  if (k === "OTB") return "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
  if (k === "SWITCH" || k === "ROUTER") return "border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-400";
  if (k === "RECTIFIER" || k === "POWER") return "border-violet-500/40 bg-violet-500/15 text-violet-600 dark:text-violet-400";
  return "border-border/60 bg-muted/30 text-muted-foreground";
}

export function PopRackElevationCanvas({
  racks,
  selectedRackId,
  mountedDevices,
  onSelectRackId,
  onCreateNewRack,
  onEditRack,
  onResetRack,
  onDeleteRack,
  onMountDevice,
  onUnmountDevice,
  onEmptySlotClick,
  showUnmountedTray = true,
  unmountedCount = 0,
  onToggleUnmountedTray,
}: PopRackElevationCanvasProps) {
  const { t } = useTranslate();
  const activeRack = racks.find((r) => r.id === selectedRackId) || racks[0];
  const maxU = activeRack?.rack_u_height || 42;

  const [dragOverU, setDragOverU] = useState<number | null>(null);
  const [dragCollides, setDragCollides] = useState(false);
  const [unmountingId, setUnmountingId] = useState<string | null>(null);

  // Modals for Reset & Delete
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Map each U to device if occupied
  const slotOccupancy = new Map<number, { device: DeviceToMount; isBase: boolean; uIndex: number }>();

  mountedDevices.forEach((dev) => {
    const baseU = Number(dev.rack_unit_position);
    const h = Number(dev.u_height) || 1;
    if (baseU && baseU >= 1 && baseU <= maxU) {
      for (let i = 0; i < h; i++) {
        const u = baseU + i;
        if (u <= maxU) {
          slotOccupancy.set(u, {
            device: dev,
            isBase: i === 0,
            uIndex: i,
          });
        }
      }
    }
  });

  function canFit(startU: number, height: number, excludeDeviceId?: string) {
    if (startU < 1 || startU + height - 1 > maxU) return false;
    for (let i = 0; i < height; i++) {
      const u = startU + i;
      const occ = slotOccupancy.get(u);
      if (occ && occ.device.id !== excludeDeviceId) {
        return false;
      }
    }
    return true;
  }

  function handleDragOver(e: React.DragEvent, u: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    try {
      const raw = e.dataTransfer.getData("application/json");
      if (raw) {
        const parsed = JSON.parse(raw);
        const h = Number(parsed.uHeight) || 1;
        const fits = canFit(u, h, parsed.deviceId);
        setDragCollides(!fits);
      }
    } catch {
      // fallback
    }

    setDragOverU(u);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragOverU(null);
    setDragCollides(false);
  }

  function handleDrop(e: React.DragEvent, targetU: number) {
    e.preventDefault();
    setDragOverU(null);
    setDragCollides(false);

    try {
      const raw = e.dataTransfer.getData("application/json");
      if (!raw) return;
      const { deviceId, uHeight } = JSON.parse(raw);
      const h = Number(uHeight) || 1;

      if (!canFit(targetU, h, deviceId)) {
        return;
      }

      void onMountDevice(deviceId, activeRack.id, targetU, h);
    } catch (err) {
      console.warn("Drop mount failed:", err);
    }
  }

  function handleUnmount(deviceId: string) {
    void onUnmountDevice(deviceId);
  }

  async function handleConfirmReset() {
    if (!activeRack || !onResetRack) return;
    setActionLoading(true);
    try {
      await onResetRack(activeRack.id);
      setConfirmResetOpen(false);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!activeRack || !onDeleteRack) return;
    setActionLoading(true);
    try {
      await onDeleteRack(activeRack.id);
      setConfirmDeleteOpen(false);
    } finally {
      setActionLoading(false);
    }
  }

  // Render U slots from top (maxU) to bottom (1)
  const uSlots = Array.from({ length: maxU }, (_, i) => maxU - i);

  return (
    <Card className="rounded-2xl border-border/60 shadow-xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Rack Selector Tabs, Action Menu, & Add Rack */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {racks.length === 0 ? (
              <span className="text-xs text-muted-foreground">{t("rackElevation.noRack")}</span>
            ) : (
              racks.map((rack) => {
                const isActive = rack.id === activeRack?.id;
                return (
                  <div key={rack.id} className="flex items-center">
                    <Button
                      type="button"
                      size="sm"
                      variant={isActive ? "default" : "outline"}
                      className={`h-8 text-xs font-mono font-medium ${isActive ? "rounded-r-none border-r-0" : "rounded-xl"}`}
                      onClick={() => onSelectRackId(rack.id)}
                    >
                      <Server className="mr-1.5 size-3.5" />
                      <span>{rack.device_name} ({rack.rack_u_height}U)</span>
                    </Button>

                    {/* Context menu attached to the active rack tab */}
                    {isActive ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            size="sm"
                            variant="default"
                            className="h-8 w-7 rounded-l-none px-0 border-l border-primary-foreground/20"
                            title={t("rackElevation.rackOptions")}
                          >
                            <MoreVertical className="size-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-48 rounded-xl border-border/60">
                          {onEditRack ? (
                            <DropdownMenuItem onClick={() => onEditRack(activeRack)}>
                              <Pencil className="mr-2 size-3.5 text-muted-foreground" />
                              <span>{t("rackElevation.editRack")}</span>
                            </DropdownMenuItem>
                          ) : null}

                          {onResetRack ? (
                            <DropdownMenuItem onClick={() => setConfirmResetOpen(true)}>
                              <RotateCcw className="mr-2 size-3.5 text-amber-500" />
                              <span>{t("rackElevation.resetRack")}</span>
                            </DropdownMenuItem>
                          ) : null}

                          <DropdownMenuSeparator />

                          {onDeleteRack ? (
                            <DropdownMenuItem
                              onClick={() => setConfirmDeleteOpen(true)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 size-3.5" />
                              <span>{t("rackElevation.deleteRack")}</span>
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-2">
            {onToggleUnmountedTray ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 rounded-xl border-border/60 bg-muted/20 text-xs font-mono font-medium hover:bg-muted/40 active:scale-[0.98]"
                onClick={onToggleUnmountedTray}
                title={showUnmountedTray ? t("rackElevation.hideTray") : t("rackElevation.showTray")}
              >
                {showUnmountedTray ? (
                  <>
                    <PanelRightClose className="mr-1.5 size-3.5 text-muted-foreground" />
                    <span>{t("rackElevation.hideTrayWithCount", { count: unmountedCount })}</span>
                  </>
                ) : (
                  <>
                    <PanelRightOpen className="mr-1.5 size-3.5 text-primary" />
                    <span>{t("rackElevation.unmountedWithCount", { count: unmountedCount })}</span>
                  </>
                )}
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-xl border-border/60 bg-muted/20 text-xs font-semibold hover:bg-muted/40 active:scale-[0.98]"
              onClick={onCreateNewRack}
            >
              <Plus className="mr-1.5 size-3.5" />
              <span>{t("rackElevation.addRack")}</span>
            </Button>
          </div>
        </div>

        {/* Rack Elevation Cabinet Frame (Double-Bezel Standard) */}
        {!activeRack ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-muted/10 p-10 text-center text-xs text-muted-foreground space-y-3">
            <Server className="size-10 text-muted-foreground/40" />
            <p className="font-semibold text-sm text-foreground">{t("rackElevation.emptyTitle")}</p>
            <p className="max-w-sm">
              {t("rackElevation.emptyDescription")}
            </p>
            <Button type="button" size="sm" onClick={onCreateNewRack}>
              <Plus className="mr-1.5 size-4" />
              {t("rackElevation.createNow")}
            </Button>
          </div>
        ) : (
          <div className="rounded-[1.5rem] border border-border/60 bg-muted/15 p-2 sm:p-3 shadow-inner">
            <div className="rounded-xl border border-border/80 bg-background/95 overflow-hidden shadow-xs">
              {/* Cabinet Top Header Strip */}
              <div className="flex items-center justify-between bg-muted/40 px-4 py-2 border-b border-border/60 font-mono text-[10px] text-muted-foreground">
                <span>EIA-310 19&quot; STANDARD CABINET</span>
                <span className="font-semibold text-foreground">{activeRack.device_name} ({activeRack.rack_u_height}U)</span>
                <span>TOP OF RACK</span>
              </div>

              {/* Slots List */}
              <div className="divide-y divide-border/30">
                {uSlots.map((u) => {
                  const occ = slotOccupancy.get(u);

                  // If slot is occupied by device
                  if (occ) {
                    const { device, uIndex } = occ;
                    const h = Number(device.u_height) || 1;
                    const isTopSlot = uIndex === h - 1;

                    return (
                      <div
                        key={u}
                        className={`flex min-h-[36px] items-stretch transition-colors ${
                          isTopSlot ? "border-t-2 border-primary/50" : ""
                        }`}
                      >
                        {/* U Number Label (Left Rail) */}
                        <div className="flex w-12 shrink-0 items-center justify-center border-r border-border/50 bg-muted/30 font-mono text-[11px] tabular-nums font-bold text-muted-foreground">
                          U{u}
                        </div>

                        {/* Device Content */}
                        <div
                          draggable={isTopSlot}
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              "application/json",
                              JSON.stringify({
                                deviceId: device.id,
                                deviceName: device.device_name,
                                uHeight: h,
                              })
                            );
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          className={`flex-1 flex items-center justify-between px-3 py-1.5 gap-2 bg-card ${
                            isTopSlot ? "cursor-grab active:cursor-grabbing hover:bg-muted/20" : ""
                          }`}
                        >
                          {isTopSlot ? (
                            <>
                              <div className="flex items-center gap-2 min-w-0">
                                <GripVertical className="size-3 text-muted-foreground/40 shrink-0" />
                                <Badge
                                  variant="outline"
                                  className={`font-mono text-[9px] uppercase px-1.5 py-0 ${getDeviceTypeBadgeStyle(
                                    device.device_type_key
                                  )}`}
                                >
                                  {device.device_type_key}
                                </Badge>
                                <span className="font-bold text-xs text-foreground truncate" title={device.device_name}>
                                  {device.device_name}
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  ({h}U)
                                </span>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <Button asChild variant="ghost" size="icon" className="size-6 rounded-md hover:bg-muted" title={t("rackElevation.openDetail")}>
                                  <Link href={`/data-management/list/${deviceTypeKeyToSlug(device.device_type_key)}/${device.id}`}>
                                    <ExternalLink className="size-3 text-muted-foreground" />
                                  </Link>
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-6 rounded-md text-destructive hover:bg-destructive/10"
                                  onClick={() => handleUnmount(device.id)}
                                  disabled={unmountingId === device.id}
                                  title={t("rackElevation.unmountTitle")}
                                >
                                  <Unlink className="size-3" />
                                </Button>
                              </div>
                            </>
                          ) : (
                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60 font-mono italic">
                              <span>{t("rackElevation.spanSlot", { name: device.device_name })}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // Empty Slot
                  const isHovered = dragOverU === u;
                  return (
                    <div
                      key={u}
                      onDragOver={(e) => handleDragOver(e, u)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, u)}
                      onClick={() => onEmptySlotClick(u)}
                      className={`group flex min-h-[36px] items-stretch transition-[color,background-color,border-color,box-shadow] duration-150 cursor-pointer ${
                        isHovered
                          ? dragCollides
                            ? "bg-destructive/15 border-2 border-destructive"
                            : "bg-emerald-500/15 border-2 border-emerald-500"
                          : "hover:bg-muted/30"
                      }`}
                    >
                      {/* U Number Label (Left Rail) */}
                      <div className="flex w-12 shrink-0 items-center justify-center border-r border-border/50 bg-muted/20 font-mono text-[11px] tabular-nums text-muted-foreground group-hover:text-primary transition-colors">
                        U{u}
                      </div>

                      {/* Empty Slot Area */}
                      <div className="flex-1 flex items-center justify-between px-3 py-1 border border-dashed border-transparent group-hover:border-border/60 text-xs text-muted-foreground/60 group-hover:text-muted-foreground">
                        <span className="font-mono text-[10px] tracking-wide">
                          {isHovered ? (dragCollides ? t("rackElevation.slotBentrok") : t("rackElevation.slotDropHere")) : t("rackElevation.slotEmpty")}
                        </span>
                        <span className="opacity-0 group-hover:opacity-100 text-xs font-medium text-primary font-semibold transition-opacity">
                          {t("rackElevation.mountAction")}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cabinet Bottom Strip */}
              <div className="flex items-center justify-between bg-muted/40 px-4 py-2 border-t border-border/60 font-mono text-[10px] text-muted-foreground">
                <span>BOTTOM OF RACK</span>
                <span>U1 / FLOOR</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      {/* Alert Dialog: Confirm Reset Rack */}
      <AlertDialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <AlertDialogContent className="max-w-md rounded-2xl border-border/60 shadow-lg p-5 sm:p-6 space-y-4">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              {t("rackElevation.resetTitle", { name: activeRack?.device_name ?? "" })}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t("rackElevation.resetDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2 border-t border-border/40">
            <AlertDialogCancel className="rounded-xl border-border/60 text-xs">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
              onClick={() => void handleConfirmReset()}
              disabled={actionLoading}
            >
              {actionLoading ? t("common.processing") : t("rackElevation.resetAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Alert Dialog: Confirm Delete Rack */}
      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent className="max-w-md rounded-2xl border-border/60 shadow-lg p-5 sm:p-6 space-y-4">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-destructive">
              {t("rackElevation.deleteTitle", { name: activeRack?.device_name ?? "" })}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t("rackElevation.deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2 border-t border-border/40">
            <AlertDialogCancel className="rounded-xl border-border/60 text-xs">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-destructive text-destructive-foreground text-xs font-semibold hover:bg-destructive/90"
              onClick={() => void handleConfirmDelete()}
              disabled={actionLoading}
            >
              {actionLoading ? t("common.processing") : t("rackElevation.deleteAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

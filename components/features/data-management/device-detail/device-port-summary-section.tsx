"use client";

import { useMemo, useState } from "react";
import { Cable, Network } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MetricRowSkeleton, PortCardGridSkeleton } from "@/components/features/data-management/device-detail/device-section-skeletons";
import { useTranslate, type TFn } from "@/lib/use-locale";

type DevicePort = {
  id: string;
  port_index: number;
  port_label?: string | null;
  port_type?: string | null;
  direction?: string | null;
  status?: string | null;
  core_capacity?: number | null;
  core_used?: number | null;
  customer_id?: string | null;
  customer_name?: string | null;
  customer_number?: string | null;
  customer_code?: string | null;
  ont_device_id?: string | null;
  notes?: string | null;
  updated_at?: string | null;
};

type DevicePortConnection = {
  id: string;
  connection_id?: string | null;
  from_port_id?: string | null;
  to_port_id?: string | null;
  connection_type?: string | null;
  status?: string | null;
  route_id?: string | null;
  cable_device_id?: string | null;
  core_start?: number | null;
  core_end?: number | null;
  fiber_count?: number | null;
  installed_at?: string | null;
  notes?: string | null;
};

type DevicePortSummarySectionProps = {
  deviceTypeLabel: string;
  ports: DevicePort[];
  connections: DevicePortConnection[];
  coreSummary?: {
    total?: number;
    by_status?: Record<string, number>;
    core_count?: number;
    used_count?: number;
    reserved_count?: number;
  } | null;
  fiberSummary?: {
    total?: number;
    by_status?: Record<string, number>;
    loss_warnings?: number;
    damaged?: number;
  } | null;
  readiness?: {
    has_ports?: boolean;
    has_connections?: boolean;
    has_core_summary?: boolean;
    has_fiber_core_inventory?: boolean;
  } | null;
  loading: boolean;
};

export function DevicePortSummarySection({
  deviceTypeLabel,
  ports,
  connections,
  coreSummary,
  fiberSummary,
  readiness,
  loading,
}: DevicePortSummarySectionProps) {
  const { t } = useTranslate();
  const [selectedPort, setSelectedPort] = useState<DevicePort | null>(null);
  const statusCounts = useMemo(
    () => ports.reduce<Record<string, number>>((acc, port) => {
      const status = String(port.status || "idle").toLowerCase();
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {}),
    [ports],
  );
  const totalPorts = ports.length;
  const connectedPorts = ports.filter((port) => port.customer_id || port.ont_device_id || String(port.status || "").toLowerCase() === "used").length;
  const selectedPortConnections = selectedPort
    ? connections.filter((connection) => connection.from_port_id === selectedPort.id || connection.to_port_id === selectedPort.id)
    : [];

  return (
    <Card>
      <CardHeader className="px-3 py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Network className="size-4 text-muted-foreground" />
              {t("portSummary.title")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("portSummary.description", { device: deviceTypeLabel || "device" })}
            </CardDescription>
          </div>
          <Badge variant={totalPorts ? "secondary" : "outline"}>{t("portSummary.totalPort", { count: totalPorts })}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 px-3 pb-3 pt-0">
        {loading ? (
          <div className="space-y-3">
            <MetricRowSkeleton count={4} ariaLabel={t("portSummary.loading")} />
            <PortCardGridSkeleton count={3} ariaLabel={t("portSummary.loading")} />
          </div>
        ) : totalPorts ? (
          <>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <PortMetric label={t("portSummary.metricTotal")} value={totalPorts} />
              <PortMetric label={t("portSummary.metricConnected")} value={connectedPorts} tone="used" />
              <PortMetric label={t("portSummary.metricIdle")} value={statusCounts.idle || 0} tone="idle" />
              <PortMetric label={t("portSummary.metricReserved")} value={statusCounts.reserved || 0} tone="reserved" />
            </div>
            <TopologyReadinessStrip
              connections={connections.length}
              coreSummary={coreSummary}
              fiberSummary={fiberSummary}
              readiness={readiness}
            />
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
              {ports.map((port) => {
                const isConnected = Boolean(port.customer_id || port.ont_device_id) || String(port.status || "").toLowerCase() === "used";
                return (
                <Button
                  key={port.id}
                  type="button"
                  variant="outline"
                  className={`h-auto w-full flex-col items-stretch justify-start rounded-lg border p-2.5 text-left whitespace-normal transition hover:border-primary/50 hover:bg-muted/30 ${
                    isConnected ? "border-emerald-500/30 bg-emerald-500/5" : "bg-background"
                  }`}
                  onClick={() => setSelectedPort(port)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold">{port.port_label || `Port ${port.port_index}`}</p>
                    <Badge
                      variant="outline"
                      className={`shrink-0 text-[10px] ${
                        isConnected
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      {port.status || "idle"}
                    </Badge>
                  </div>
                  {isConnected ? (
                    <p className="mt-1 truncate text-[11px] font-medium text-foreground">
                      {port.customer_number ? `${port.customer_number} · ` : ""}
                      {port.customer_name || t("portSummary.ontAssigned")}
                    </p>
                  ) : (
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {t("portSummary.noAssignment")}
                    </p>
                  )}
                </Button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
            {t("portSummary.noPorts")}
          </div>
        )}
      </CardContent>
      <Dialog open={Boolean(selectedPort)} onOpenChange={(open) => !open && setSelectedPort(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedPort?.port_label || `Port ${selectedPort?.port_index ?? "-"}`}</DialogTitle>
            <DialogDescription>{t("portSummary.sheetDescription")}</DialogDescription>
          </DialogHeader>
          {selectedPort ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <PortDetail label={t("portSummary.detailStatus")} value={selectedPort.status || "idle"} />
                <PortDetail label={t("portSummary.detailType")} value={selectedPort.port_type || "-"} />
                <PortDetail label={t("portSummary.detailDirection")} value={selectedPort.direction || "-"} />
                <PortDetail label={t("portSummary.detailCore")} value={`${selectedPort.core_used ?? 0}/${selectedPort.core_capacity ?? "-"}`} />
                <PortDetail label={t("portSummary.detailCustomer")} value={customerLabel(selectedPort, t)} />
                <PortDetail label={t("portSummary.detailOnt")} value={selectedPort.ont_device_id ? t("portSummary.assigned") : "-"} />
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-medium text-muted-foreground">{t("portSummary.connection")}</p>
                  <Badge variant={selectedPortConnections.length ? "secondary" : "outline"}>{selectedPortConnections.length}</Badge>
                </div>
                {selectedPortConnections.length ? (
                  <div className="mt-2 space-y-2">
                    {selectedPortConnections.map((connection) => (
                      <div key={connection.id} className="rounded-lg border bg-background p-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{connection.status || t("portSummary.draft")}</Badge>
                          <p className="text-xs font-medium">{connection.connection_id || connection.id}</p>
                        </div>
                        <div className="mt-1.5 grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                          <span>{t("portSummary.connectionType")}: {connection.connection_type || "-"}</span>
                          <span>{t("portSummary.role")}: {connection.from_port_id === selectedPort.id ? t("portSummary.fromPort") : t("portSummary.toPort")}</span>
                          <span>{t("portSummary.detailCore")}: {formatCoreRange(connection)}</span>
                          <span>{t("portSummary.fiber")}: {connection.fiber_count ?? "-"}</span>
                        </div>
                        {connection.notes ? <p className="mt-1 text-xs text-muted-foreground">{connection.notes}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">{t("portSummary.noConnection")}</p>
                )}
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">{t("portSummary.notes")}</p>
                <p className="mt-1 text-sm">{selectedPort.notes || "-"}</p>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedPort(null)}>
              {t("portSummary.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function TopologyReadinessStrip({
  connections,
  coreSummary,
  fiberSummary,
  readiness,
}: {
  connections: number;
  coreSummary?: DevicePortSummarySectionProps["coreSummary"];
  fiberSummary?: DevicePortSummarySectionProps["fiberSummary"];
  readiness?: DevicePortSummarySectionProps["readiness"];
}) {
  const { t } = useTranslate();
  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
      <div className="rounded-md border bg-muted/20 p-2">
        <div className="flex items-center gap-2">
          <Network className="size-3.5 text-muted-foreground" />
          <p className="text-[10px] font-medium text-muted-foreground">{t("portSummary.connection")}</p>
        </div>
        <p className="mt-1 text-sm font-semibold">{connections}</p>
        <p className="text-[11px] text-muted-foreground">
          {readiness?.has_connections ? t("portSummary.edgeAvailable") : t("portSummary.noEdge")}
        </p>
      </div>
      <div className="rounded-md border bg-muted/20 p-2">
        <div className="flex items-center gap-2">
          <Cable className="size-3.5 text-muted-foreground" />
          <p className="text-[10px] font-medium text-muted-foreground">{t("portSummary.coreSummary")}</p>
        </div>
        <p className="mt-1 text-sm font-semibold">{coreSummary?.core_count ?? 0}</p>
        <p className="text-[11px] text-muted-foreground">
          {t("portSummary.usedReserved", { used: coreSummary?.used_count ?? 0, reserved: coreSummary?.reserved_count ?? 0 })}
        </p>
      </div>
      <div className="rounded-md border bg-muted/20 p-2">
        <div className="flex items-center gap-2">
          <Cable className="size-3.5 text-muted-foreground" />
          <p className="text-[10px] font-medium text-muted-foreground">{t("portSummary.fiberCore")}</p>
        </div>
        <p className="mt-1 text-sm font-semibold">{fiberSummary?.total ?? 0}</p>
        <p className="text-[11px] text-muted-foreground">
          {t("portSummary.warningDamaged", { warning: fiberSummary?.loss_warnings ?? 0, damaged: fiberSummary?.damaged ?? 0 })}
        </p>
      </div>
    </div>
  );
}

function formatCoreRange(connection: DevicePortConnection) {
  if (connection.core_start == null && connection.core_end == null) return "-";
  if (connection.core_start === connection.core_end || connection.core_end == null) return String(connection.core_start ?? "-");
  return `${connection.core_start}-${connection.core_end}`;
}

function customerLabel(port: DevicePort, t: TFn) {
  const { customer_id: assignedCustomerId } = port;
  return port.customer_name || port.customer_number || (assignedCustomerId ? t("portSummary.assigned") : "-");
}

function PortMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "used" | "idle" | "reserved";
}) {
  const toneClass =
    tone === "used"
      ? "text-emerald-700"
      : tone === "reserved"
        ? "text-amber-700"
        : tone === "idle"
          ? "text-slate-700"
          : "text-foreground";

  return (
    <div className="rounded-md border bg-background p-2">
      <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function PortDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-background p-3">
      <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-medium">{value}</p>
    </div>
  );
}

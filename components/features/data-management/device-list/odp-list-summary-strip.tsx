"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import type { OdpListSummary } from "@/lib/types/odp-summary";
import { SummarySegment, SummarySegmentSkeleton, SummaryStripShell } from "@/components/features/data-management/device-list/summary-strip";
import {
  formatValidationRate,
  calculateAvailablePorts,
  calculateAvailableCores,
  formatPortUsage,
} from "@/lib/formatters/odp-stats";
import { Boxes, Cable, CheckSquare, Cpu, MapPin, Server, ShieldCheck, Users } from "lucide-react";
import { useTranslate } from "@/lib/use-locale";

type MetricKey = "port" | "core";

interface OdpListSummaryStripProps {
  summary: OdpListSummary | null;
  popCount?: number;
  loading?: boolean;
  deviceTypeKey?: string;
  categoryLabel?: string;
}

export function OdpListSummaryStrip({
  summary,
  popCount,
  loading,
  deviceTypeKey = "ODP",
  categoryLabel = "ODP",
}: OdpListSummaryStripProps) {
  const { t } = useTranslate();
  const normalizedType = deviceTypeKey.toUpperCase();
  const isOdp = normalizedType === "ODP";

  const availableMetrics: MetricKey[] = (() => {
    if (normalizedType !== "ODP") return [];
    const metrics: MetricKey[] = ["port"];
    if ((summary?.cores?.total ?? 0) > 0) metrics.push("core");
    return metrics;
  })();
  const [metricChoice, setMetricChoice] = useState<MetricKey>("port");
  const activeMetric = availableMetrics.includes(metricChoice) ? metricChoice : "port";

  if (loading || !summary) {
    const skeletonCount = popCount == null ? 4 : 3;
    return <SummarySegmentSkeleton count={skeletonCount} />;
  }

  const validationStats = formatValidationRate(summary.validated, summary.total);
  const actualPopCount = popCount ?? 0;

  const specificMetric = (() => {
    const coreTotal = summary.cores?.total ?? 0;
    const coreUsed = summary.cores?.used ?? 0;
    const portTotal = summary.ports.total;
    const portUsed = summary.ports.used;

    if (normalizedType === "ODP" && activeMetric === "core") {
      const availableCores = calculateAvailableCores(coreTotal, coreUsed);
      return {
        label: t("deviceList.summary.core"),
        value: formatPortUsage(coreUsed, coreTotal).label,
        caption: t("deviceList.summary.coreCaption", { count: availableCores }),
        icon: Cpu,
      };
    }

    if (["ODC", "OTB", "JC"].includes(normalizedType)) {
      if (coreTotal > 0 || portTotal === 0) {
        const coreUsage = formatPortUsage(coreUsed, coreTotal);
        const availableCores = calculateAvailableCores(coreTotal, coreUsed);
        return {
          label: t("deviceList.summary.core"),
          value: coreUsage.label,
          caption: t("deviceList.summary.coreCaption", { count: availableCores }),
          icon: Cpu,
          tone: "slate" as const,
        };
      }
    }

    if (normalizedType === "CABLE") {
      const lengthM = summary.cableLengthM ?? 0;
      const formattedLength =
        lengthM >= 1000
          ? `${(lengthM / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} km`
          : `${Math.round(lengthM).toLocaleString("id-ID")} m`;
      return {
        label: t("deviceList.summary.cableLength"),
        value: formattedLength,
        caption: t("deviceList.summary.cableLengthCaption", { count: coreTotal }),
        icon: Cable,
        tone: "slate" as const,
      };
    }

    if (normalizedType === "ONT") {
      const linked = summary.customerLinkedCount ?? 0;
      const unlinked = Math.max(0, summary.total - linked);
      return {
        label: t("deviceList.summary.customerLinked"),
        value: `${linked}/${summary.total}`,
        caption: t("deviceList.summary.customerLinkedCaption", { count: unlinked }),
        icon: Users,
        tone: "slate" as const,
      };
    }

    if (["RACK", "RECTIFIER"].includes(normalizedType)) {
      const active = summary.activeCount ?? 0;
      return {
        label: t("deviceList.summary.activeStatus"),
        value: `${active}/${summary.total}`,
        caption: t("deviceList.summary.activeStatusCaption", { count: active }),
        icon: ShieldCheck,
        tone: "slate" as const,
      };
    }

    const portUsage = formatPortUsage(portUsed, portTotal);
    const availablePorts = calculateAvailablePorts(portTotal, portUsed);
    return {
      label: t("deviceList.summary.port"),
      value: portUsage.label,
      caption: t("deviceList.summary.portCaption", { count: availablePorts }),
      icon: Server,
      tone: "slate" as const,
    };
  })();

  return (
    <SummaryStripShell>
      <SummarySegment
        label={isOdp ? t("deviceList.summary.totalOdp") : t("deviceList.summary.totalDevice", { label: categoryLabel })}
        value={String(summary.total)}
        caption={isOdp ? t("deviceList.summary.totalOdpCaption") : t("deviceList.summary.totalDeviceCaption", { label: categoryLabel })}
        icon={Boxes}
      />
      <SummarySegment
        label={t("deviceList.summary.validation")}
        value={validationStats.rate ?? "--"}
        caption={t("deviceList.summary.validationCaption", {
          validated: summary.validated,
          total: summary.total,
        })}
        icon={CheckSquare}
        tone={validationStats.isHigh ? "positive" : "attention"}
      />
      {availableMetrics.length > 1 ? (
        <MetricSegment
          label={specificMetric.label}
          value={specificMetric.value}
          caption={specificMetric.caption}
          icon={specificMetric.icon}
          metrics={availableMetrics}
          active={activeMetric}
          onSelect={setMetricChoice}
        />
      ) : (
        <SummarySegment
          label={specificMetric.label}
          value={specificMetric.value}
          caption={specificMetric.caption}
          icon={specificMetric.icon}
        />
      )}
      {popCount == null ? (
        <SummarySegment
          label={t("deviceList.summary.popCoverage")}
          value={String(actualPopCount)}
          caption={t("deviceList.summary.popCoverageCaption", { count: actualPopCount })}
          icon={MapPin}
        />
      ) : null}
    </SummaryStripShell>
  );
}

function MetricSegment({
  label,
  value,
  caption,
  icon: Icon,
  metrics,
  active,
  onSelect,
}: {
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  metrics: MetricKey[];
  active: MetricKey;
  onSelect: (metric: MetricKey) => void;
}) {
  const { t } = useTranslate();
  const metricLabel: Record<MetricKey, string> = {
    port: t("deviceList.summary.port"),
    core: t("deviceList.summary.core"),
  };
  return (
    <div className="min-w-36 flex-1 snap-start p-3">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 truncate font-mono text-xl font-semibold leading-none tabular-nums text-foreground" title={value}>
        {value}
      </p>
      <p className="mt-1 truncate text-xs text-muted-foreground" title={caption}>
        {caption}
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        <span className="text-xs text-muted-foreground/70">{t("deviceList.summary.metricFilter")}</span>
        <span className="flex items-center gap-0.5">
        {metrics.map((metric) => (
          <button
            key={metric}
            type="button"
            aria-pressed={metric === active}
            onClick={() => onSelect(metric)}
            className={`rounded-full px-2 py-0.5 text-xs font-medium transition-[color,background-color,border-color] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none ${
              metric === active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            }`}
          >
            {metricLabel[metric]}
          </button>
        ))}
        </span>
      </div>
    </div>
  );
}

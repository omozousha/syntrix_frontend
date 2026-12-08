"use client";

import { Boxes, CheckSquare, MapPin, Shield, Users } from "lucide-react";
import { SummarySegment, SummaryStripShell } from "@/components/features/data-management/device-list/summary-strip";
import { useTranslate } from "@/lib/use-locale";

export function DataListKpiStrip({
  total,
  categoryLabel,
  selectedCount,
  supportsPopFilter,
  isPopFilterActive,
  selectedPopLabel,
  isMasterCategory,
  activeCount,
  archivedCount,
  customerCount,
}: {
  total: number;
  categoryLabel: string;
  selectedCount: number;
  supportsPopFilter: boolean;
  isPopFilterActive: boolean;
  selectedPopLabel: string;
  isMasterCategory?: boolean;
  activeCount?: number;
  archivedCount?: number;
  customerCount?: number;
}) {
  const { t, locale } = useTranslate();
  const numberLocale = locale === "en" ? "en-US" : "id-ID";
  const segments = [
    {
      key: "total",
      label: t("deviceList.kpi.totalData"),
      value: total.toLocaleString(numberLocale),
      caption: t("deviceList.kpi.totalCaption", { category: categoryLabel }),
      icon: Boxes,
    },
  ] as Array<{
    key: string;
    label: string;
    value: string;
    caption: string;
    icon: typeof Boxes;
    tone?: "positive" | "attention";
  }>;

  if (isMasterCategory) {
    segments.push(
      {
        key: "active",
        label: t("deviceList.kpi.active"),
        value: String(activeCount ?? 0),
        caption: t("deviceList.kpi.activeItems"),
        icon: CheckSquare,
        tone: "positive",
      },
      {
        key: "inactive",
        label: t("deviceList.kpi.inactive"),
        value: String(archivedCount ?? 0),
        caption: t("deviceList.kpi.inactiveItems"),
        icon: Shield,
        tone: archivedCount ? "attention" : undefined,
      },
    );
  } else {
    segments.push({
      key: "filter",
      label: t("deviceList.kpi.popFilter"),
      value: supportsPopFilter && isPopFilterActive ? t("deviceList.kpi.active") : t("deviceList.kpi.all"),
      caption: selectedPopLabel || t("deviceList.kpi.allPop"),
      icon: MapPin,
      tone: supportsPopFilter && isPopFilterActive ? "positive" : undefined,
    });
    if (customerCount !== undefined) {
      segments.push({
        key: "customers",
        label: t("deviceList.kpi.totalCustomers"),
        value: customerCount.toLocaleString(numberLocale),
        caption: t("deviceList.kpi.customerCaption"),
        icon: Users,
      });
    }
    segments.push({
      key: "selected",
      label: t("deviceList.kpi.selected"),
      value: selectedCount.toLocaleString(numberLocale),
      caption: t("deviceList.kpi.selectedCaption"),
      icon: CheckSquare,
      tone: selectedCount > 0 ? "attention" : undefined,
    });
  }

  return (
    <SummaryStripShell>
      {segments.map((segment) => (
        <SummarySegment
          key={segment.key}
          label={segment.label}
          value={segment.value}
          caption={segment.caption}
          icon={segment.icon}
          tone={segment.tone}
        />
      ))}
    </SummaryStripShell>
  );
}

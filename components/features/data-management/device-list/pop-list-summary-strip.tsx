"use client";

import { Boxes, Building2, MapPin, Users } from "lucide-react";
import { SummarySegment, SummarySegmentSkeleton, SummaryStripShell } from "@/components/features/data-management/device-list/summary-strip";
import { useTranslate } from "@/lib/use-locale";

interface PopListSummaryStripProps {
  total: number;
  activeCount?: number;
  archivedCount?: number;
  customerCount?: number;
  loading?: boolean;
}

export function PopListSummaryStrip({
  total,
  activeCount,
  archivedCount,
  customerCount,
  loading = false,
}: PopListSummaryStripProps) {
  const { t } = useTranslate();

  if (loading) return <SummarySegmentSkeleton count={4} />;

  const activeValue = activeCount != null ? `${activeCount}/${total}` : String(total);
  const archivedValue = archivedCount != null ? String(archivedCount) : "--";
  const customerValue = customerCount != null ? String(customerCount) : "--";

  return (
    <SummaryStripShell>
      <SummarySegment label={t("deviceList.summary.totalPop")} value={String(total)} caption={t("deviceList.summary.totalPopCaption")} icon={Boxes} />
      <SummarySegment label={t("deviceList.summary.activeStatus")} value={activeValue} caption={t("deviceList.summary.activeStatusCaption", { count: activeCount ?? total })} icon={Building2} tone="positive" />
      <SummarySegment label={t("deviceList.summary.archived")} value={archivedValue} caption={t("deviceList.summary.archivedCaption", { count: archivedCount ?? 0 })} icon={MapPin} />
      <SummarySegment label={t("deviceList.summary.customerCoverage")} value={customerValue} caption={t("deviceList.summary.customerCoverageCaption", { count: customerCount ?? 0 })} icon={Users} tone="attention" />
    </SummaryStripShell>
  );
}
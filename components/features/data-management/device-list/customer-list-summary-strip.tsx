"use client";

import { Ban, CheckCircle2, Clock, PauseCircle, UserPlus, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SummarySegment, SummarySegmentSkeleton, SummaryStripShell } from "@/components/features/data-management/device-list/summary-strip";
import { useTranslate } from "@/lib/use-locale";

export const CUSTOMER_STATUSES = ["active", "prospect", "freeze", "inactive", "terminated"] as const;
export type CustomerStatusCounts = Partial<Record<(typeof CUSTOMER_STATUSES)[number], number>>;

const STATUS_ICON: Record<(typeof CUSTOMER_STATUSES)[number], { icon: LucideIcon; tone?: "positive" | "attention" }> = {
  active: { icon: CheckCircle2, tone: "positive" },
  prospect: { icon: UserPlus },
  freeze: { icon: PauseCircle, tone: "attention" },
  inactive: { icon: Clock },
  terminated: { icon: Ban },
};

export function CustomerListSummaryStrip({
  counts,
  loading,
}: {
  counts: CustomerStatusCounts | null;
  loading: boolean;
}) {
  const { t, locale } = useTranslate();
  const numberLocale = locale === "en" ? "en-US" : "id-ID";

  if (loading) return <SummarySegmentSkeleton count={CUSTOMER_STATUSES.length + 1} />;

  const total = counts ? CUSTOMER_STATUSES.reduce((sum, status) => sum + (counts[status] ?? 0), 0) : null;
  const percentOf = (value: number) =>
    total ? Math.round((value / total) * 100) : 0;

  return (
    <SummaryStripShell>
      <SummarySegment
        label={t("customerList.summary.total")}
        value={total == null ? "--" : total.toLocaleString(numberLocale)}
        caption={t("customerList.summary.totalCaption")}
        icon={Users}
      />
      {CUSTOMER_STATUSES.map((status) => {
        const count = counts?.[status];
        return (
          <SummarySegment
            key={status}
            label={t(`common.status.${status}` as Parameters<typeof t>[0])}
            value={count == null ? "--" : count.toLocaleString(numberLocale)}
            caption={count == null ? t("customerList.summary.unavailable") : t("customerList.summary.share", { percent: percentOf(count) })}
            icon={STATUS_ICON[status].icon}
            tone={STATUS_ICON[status].tone}
          />
        );
      })}
    </SummaryStripShell>
  );
}

"use client";

import { Eye, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslate } from "@/lib/use-locale";

type GenericItem = Record<string, unknown> & {
  id: string;
};

type ValidationBadge = {
  label: string;
  className: string;
  title: string;
} | null;

export function DataMobileList({
  rows,
  showValidationBadge,
  supportsPopFilter,
  canTraceTopology,
  selectedIds,
  getPrimaryName,
  getPrimaryCode,
  getStatus,
  getUpdatedAt,
  getPopLabel,
  getValidationBadge,
  onOpenDetail,
  onOpenTrace,
  onToggleSelection,
}: {
  rows: GenericItem[];
  showValidationBadge: boolean;
  supportsPopFilter: boolean;
  canTraceTopology: boolean;
  selectedIds: Set<string>;
  getPrimaryName: (row: GenericItem) => string;
  getPrimaryCode: (row: GenericItem) => string;
  getStatus: (row: GenericItem) => string;
  getUpdatedAt: (row: GenericItem) => string;
  getPopLabel: (row: GenericItem) => string;
  getValidationBadge: (row: GenericItem) => ValidationBadge;
  onOpenDetail: (row: GenericItem) => void;
  onOpenTrace: (row: GenericItem) => void;
  onToggleSelection: (row: GenericItem) => void;
}) {
  const { t } = useTranslate();

  return (
    <div className="space-y-2 md:hidden">
      {rows.map((row) => {
        const validation = getValidationBadge(row);
        const primaryName = getPrimaryName(row);
        const primaryCode = getPrimaryCode(row);
        const isSelected = selectedIds.has(row.id);

        return (
          <div
            key={row.id}
            className={`rounded-2xl border bg-card p-3 shadow-2xs transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none ${
              isSelected ? "border-primary/60 bg-primary/5" : "border-border/60"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => onToggleSelection(row)}
                  aria-label={t("deviceList.mobile.selectRow", { name: primaryName || row.id })}
                  className="mt-0.5"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-semibold">{primaryName || "-"}</p>
                  <p className="truncate font-mono text-xs tabular-nums text-muted-foreground">{primaryCode || "-"}</p>
                </div>
              </div>
              {showValidationBadge && validation ? (
                <span title={validation.title} className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium leading-tight ${validation.className}`}>
                  {validation.label}
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="text-xs font-medium">
                {t("deviceList.mobile.status")} <span className="font-semibold text-foreground">{getStatus(row) || "-"}</span>
              </span>
              <span className="font-mono text-xs tabular-nums">{getUpdatedAt(row)}</span>
            </div>
            {supportsPopFilter ? (
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {t("deviceList.mobile.pop")} <span className="text-foreground">{getPopLabel(row) || "-"}</span>
              </p>
            ) : null}
            <div className="mt-3 flex items-center justify-end gap-2 border-t border-border/40 pt-2">
              {canTraceTopology ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenTrace(row)}
                  className="h-8 rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                >
                  <Waypoints className="mr-1 size-3.5" />
                  {t("deviceList.mobile.trace")}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenDetail(row)}
                className="h-8 rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
              >
                <Eye className="mr-1 size-3.5" />
                {t("deviceList.mobile.detail")}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

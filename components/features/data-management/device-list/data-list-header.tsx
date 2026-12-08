"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, Filter, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslate } from "@/lib/use-locale";
import { cn } from "@/lib/utils";

export function DataListHeader({
  label,
  description,
  isRegionScoped,
  canCreateMaster,
  createDisabled = false,
  createDisabledReason,
  isMasterCategory,
  filterVisible,
  activeFilterCount,
  onToggleFilter,
  onCreate,
  onSync,
  syncLoading = false,
  children,
}: {
  label: string;
  description?: string;
  isRegionScoped: boolean;
  canCreateMaster: boolean;
  createDisabled?: boolean;
  createDisabledReason?: string;
  isMasterCategory: boolean;
  filterVisible: boolean;
  activeFilterCount: number;
  onToggleFilter: () => void;
  onCreate: () => void;
  onSync?: () => void;
  syncLoading?: boolean;
  children?: ReactNode;
}) {
  const { t } = useTranslate();

  return (
    <div className="flex flex-col gap-3 border-b border-border/40 pb-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight">{label}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {description ? <span className="truncate">{description}</span> : null}
            <Badge variant="outline" className="text-xs font-medium border-border/60">
              {isRegionScoped ? t("deviceList.header.regionScoped") : t("deviceList.header.allRegions")}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleFilter}
            aria-expanded={filterVisible}
            className="h-8 gap-1.5 rounded-full border-border/60 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
          >
            <Filter className="size-3.5" />
            <span>{filterVisible ? t("deviceList.filter.toggleHide") : t("deviceList.filter.toggleShow")}</span>
            {activeFilterCount > 0 ? (
              <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-xs font-semibold tabular-nums text-primary">
                {activeFilterCount}
              </span>
            ) : null}
            {filterVisible ? <ChevronUp className="size-3 text-muted-foreground" /> : <ChevronDown className="size-3 text-muted-foreground" />}
          </Button>
          {onSync ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSync}
              disabled={syncLoading}
              className="h-8 gap-1.5 rounded-full border-border/60 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
            >
              <RefreshCw className={cn("size-3.5", syncLoading && "animate-spin")} />
              {syncLoading ? t("deviceList.header.syncing") : t("deviceList.header.syncFromOss")}
            </Button>
          ) : null}
          {canCreateMaster ? (
            <div className="flex flex-col items-end gap-1">
              <Button
                type="button"
                size="sm"
                onClick={onCreate}
                disabled={createDisabled}
                aria-describedby={createDisabled && createDisabledReason ? "create-disabled-reason" : undefined}
                className="h-8 rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
              >
                <Plus className="mr-1.5 size-3.5" />
                {t("deviceList.header.add", { label })}
              </Button>
              {createDisabled && createDisabledReason ? (
                <p id="create-disabled-reason" className="max-w-56 text-right text-xs text-muted-foreground">
                  {createDisabledReason}
                </p>
              ) : null}
            </div>
          ) : null}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 rounded-full text-xs font-medium text-muted-foreground transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
          >
            <Link href={isMasterCategory ? "/master-data" : "/data-management"}>
              <ArrowLeft className="mr-1.5 size-3.5" />
              {t("deviceList.header.back")}
            </Link>
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "grid transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none",
          filterVisible ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none",
        )}
      >
        <div className="overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}

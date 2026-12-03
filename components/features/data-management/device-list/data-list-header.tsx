"use client";

import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslate } from "@/lib/use-locale";

export function DataListHeader({
  label,
  isRegionScoped,
  canCreateMaster,
  isMasterCategory,
  onCreate,
}: {
  label: string;
  description?: string;
  isRegionScoped: boolean;
  canCreateMaster: boolean;
  isMasterCategory: boolean;
  onCreate: () => void;
}) {
  const { t } = useTranslate();

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-card p-2.5 shadow-xs">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="text-xs font-medium font-medium text-muted-foreground">{t("deviceList.header.control")}</span>
        <Badge variant="outline" className="text-xs font-medium border-border/60 bg-background/50">
          {isRegionScoped ? t("deviceList.header.regionScoped") : t("deviceList.header.allRegions")}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canCreateMaster ? (
          <Button type="button" size="sm" onClick={onCreate} className="rounded-full pl-4 pr-1.5 text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">
            {t("deviceList.header.add", { label })}
            <span className="ml-2 flex size-6 items-center justify-center rounded-full bg-white/20 dark:bg-white/15">
              <Plus className="size-4" />
            </span>
          </Button>
        ) : null}
        <Button asChild variant="outline" size="sm" className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">
          <Link href={isMasterCategory ? "/master-data" : "/data-management"}>
            <ArrowLeft className="mr-2 size-4" />
            {t("deviceList.header.back")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

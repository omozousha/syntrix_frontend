import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/lib/use-locale";

type DeviceDetailHeaderProps = {
  categoryLabel: string;
  backHref: string;
  actions?: ReactNode;
};

export function DeviceDetailHeader({ categoryLabel, backHref, actions }: DeviceDetailHeaderProps) {
  const { t } = useTranslate();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="min-w-0 truncate text-lg font-semibold tracking-tight">{t("deviceDetail.title", { category: categoryLabel })}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Button asChild variant="outline">
          <Link href={backHref}>
            <ArrowLeft className="mr-2 size-4" />
            {t("deviceDetail.back")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

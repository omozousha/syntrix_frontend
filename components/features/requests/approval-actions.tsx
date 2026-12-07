"use client";

import { Check, Pencil, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/lib/use-locale";

export function ApprovalActions({
  acting,
  showResubmit,
  approveLabel,
  rejectLabel,
  onApprove,
  onReject,
  onResubmit,
  onEditAndResubmit,
}: {
  acting: boolean;
  showResubmit: boolean;
  approveLabel: string;
  rejectLabel: string;
  onApprove: () => void;
  onReject: () => void;
  onResubmit: () => void;
  onEditAndResubmit?: () => void;
}) {
  const { t } = useTranslate();
  if (showResubmit) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/20 p-2.5 shadow-2xs sm:flex-row sm:justify-end">
        {onEditAndResubmit && (
          <Button type="button" variant="outline" onClick={onEditAndResubmit} disabled={acting} className="min-h-10 w-full rounded-full transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none sm:w-auto">
            <Pencil className="mr-2 size-4" />
            {t("approvalActions.editResubmit")}
          </Button>
        )}
        <Button type="button" onClick={onResubmit} disabled={acting} className="min-h-10 w-full rounded-full transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none sm:w-auto">
          <RefreshCw className="mr-2 size-4" />
          {t("approvalActions.resubmitDirect")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/20 p-2.5 shadow-2xs sm:flex-row sm:justify-end">
      <Button type="button" onClick={onApprove} disabled={acting} className="min-h-10 w-full rounded-full transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none sm:w-auto">
        <Check className="mr-2 size-4" />
        {approveLabel}
      </Button>
      <Button type="button" variant="destructive" onClick={onReject} disabled={acting} className="min-h-10 w-full rounded-full transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none sm:w-auto">
        <X className="mr-2 size-4" />
        {rejectLabel}
      </Button>
    </div>
  );
}

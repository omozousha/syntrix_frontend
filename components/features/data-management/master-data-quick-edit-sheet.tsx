"use client";

import type { ReactNode } from "react";
import { useTranslate } from "@/lib/use-locale";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SimpleDropdown } from "@/components/ui/simple-dropdown";

type MasterDataQuickEditSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryLabel: string;
  formContent: ReactNode;
  showStatus: boolean;
  statusValue: string;
  onStatusChange: (value: string) => void;
  error: string;
  actionLoading: boolean;
  hasFieldErrors: boolean;
  onSave: () => void;
};

export function MasterDataQuickEditSheet({
  open,
  onOpenChange,
  categoryLabel,
  formContent,
  showStatus,
  statusValue,
  onStatusChange,
  error,
  actionLoading,
  hasFieldErrors,
  onSave,
}: MasterDataQuickEditSheetProps) {
  const { t } = useTranslate();
  const disabled = actionLoading || hasFieldErrors;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader>
          <p className="text-xs font-medium text-muted-foreground">
            {t("masterData.quickEdit.eyebrow")}
          </p>
          <SheetTitle className="text-base font-semibold text-foreground">
            {t("masterData.quickEdit.title", { label: categoryLabel })}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            {t("masterData.quickEdit.description")}
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="scroll-area-block flex-1 min-h-0 px-4">
          <div className="grid gap-3">
            {formContent}
            {showStatus ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  {t("masterData.quickEdit.status")}
                </Label>
                <SimpleDropdown
                  value={statusValue}
                  onValueChange={onStatusChange}
                  options={[
                    { value: "true", label: t("common.status.active") },
                    { value: "false", label: t("common.status.inactive") },
                  ]}
                />
              </div>
            ) : null}
            {error ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            ) : null}
          </div>
        </ScrollArea>
        <SheetFooter className="mt-2 shrink-0 border-t border-border/40 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={disabled}
            className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            onClick={onSave}
            disabled={disabled}
            className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
          >
            {actionLoading ? t("common.saving") : t("common.save")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

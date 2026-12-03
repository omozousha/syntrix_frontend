"use client";

import { useTranslate } from "@/lib/use-locale";
import type { MessageKey } from "@/lib/locales";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type MasterDataRenameDialogProps = {
  open: boolean;
  onClose: () => void;
  categoryLabel: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  actionLoading: boolean;
  onConfirm: () => void;
};

export function MasterDataRenameDialog({
  open,
  onClose,
  categoryLabel,
  label,
  value,
  onValueChange,
  actionLoading,
  onConfirm,
}: MasterDataRenameDialogProps) {
  const { t } = useTranslate();
  return (
    <AlertDialog open={open} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="rounded-2xl border border-border/60 shadow-lg">
        <AlertDialogHeader>
          <p className="text-xs font-medium text-muted-foreground">
            MASTER DATA / RENAME
          </p>
          <AlertDialogTitle className="text-base font-semibold">
            Rename {categoryLabel}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-muted-foreground">
            {t("masterData.rename.description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder={t("masterData.rename.placeholder", { label })}
          className="h-9 rounded-xl border-border/60 bg-card text-xs shadow-2xs"
        />
        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={actionLoading}
            className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
          >
            {t("common.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={actionLoading}
            onClick={onConfirm}
            className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
          >
            {actionLoading ? t("common.saving") : t("common.save")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

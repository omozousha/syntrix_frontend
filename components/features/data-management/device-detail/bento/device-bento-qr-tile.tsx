"use client";

import { useState } from "react";
import Image from "next/image";
import { Download, QrCode, Copy, Check, BellRing } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/lib/use-locale";

type DeviceBentoQrTileProps = {
  qrDataUrl: string;
  deviceTypeLabel?: string;
  onDownloadQrLabel?: () => void;
  publicUrl?: string;
  onOpenReminder?: () => void;
  reminderDisabled?: boolean;
  canSendReminder?: boolean;
};

export function DeviceBentoQrTile({
  qrDataUrl,
  deviceTypeLabel = "Device",
  onDownloadQrLabel,
  publicUrl,
  onOpenReminder,
  reminderDisabled = false,
  canSendReminder = true,
}: DeviceBentoQrTileProps) {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslate();

  function handleCopy() {
    const url = publicUrl || window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card className="flex flex-col items-center justify-between rounded-2xl border-border/60 shadow-xs text-center">
      <CardContent className="w-full p-5 sm:p-6 flex flex-col justify-between h-full">
        <div className="w-full space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <QrCode className="size-4 text-primary" />
              <span>{t("qrBento.title")}</span>
            </div>
            <span className="text-xs font-medium text-muted-foreground">ISO/IEC 18004</span>
          </div>

          {/* QR Code Canvas with Double-Bezel effect */}
          <div className="mx-auto flex size-40 items-center justify-center rounded-2xl border border-border/40 bg-muted/15 p-2 shadow-2xs">
            <div className="relative flex size-full items-center justify-center rounded-xl bg-white p-2 shadow-xs">
              {qrDataUrl ? (
                <Image
                  src={qrDataUrl}
                  alt={t("qrBento.alt")}
                  width={140}
                  height={140}
                  className="size-full object-contain"
                  unoptimized
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
                  <QrCode className="size-8 animate-pulse" />
                  <span className="font-mono text-[9px]">{t("qrBento.generating")}</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("qrBento.description")}
          </p>
        </div>

        {/* Buttons */}
        <div className="mt-4 flex w-full flex-col gap-2 pt-3 border-t border-border/40">
          {onDownloadQrLabel ? (
            <Button
              type="button"
              className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none hover:bg-primary/90"
              onClick={onDownloadQrLabel}
            >
              <Download className="mr-2 size-4" />
              <span>{t("qrBento.download")}</span>
            </Button>
          ) : null}

          {canSendReminder && onOpenReminder ? (
            <Button
              type="button"
              variant="outline"
              className="w-full h-9 rounded-xl border-border/60 bg-muted/20 text-xs font-medium hover:bg-muted/40 hover:border-primary/40 active:scale-[0.98] transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50"
              onClick={onOpenReminder}
              disabled={reminderDisabled}
            >
              <BellRing className="mr-2 size-3.5 text-primary" />
              <span>{t("qrBento.reminder")}</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            className="w-full h-9 rounded-xl border-border/60 bg-muted/20 text-xs font-medium hover:bg-muted/40 active:scale-[0.98]"
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="mr-2 size-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">{t("qrBento.copied")}</span>
              </>
            ) : (
              <>
                <Copy className="mr-2 size-3.5 text-muted-foreground" />
                <span>{t("qrBento.copyLink")}</span>
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

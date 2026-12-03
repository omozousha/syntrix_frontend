"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, FileDown, Loader2, QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  buildCustomerQrHref,
  buildPatchCordLabelPngDataUrl,
  drawPatchCordLabelPdf,
  type PatchCordLabelPayload,
} from "@/lib/qr-label";
import { toast } from "sonner";
import QRCodeLib from "qrcode";
import { useTranslate } from "@/lib/use-locale";

type CustomerBentoLabelTileProps = {
  customerId: string;
  customerCode: string;
  customerName?: string;
  popName?: string;
  portLabel?: string;
  odpName?: string;
  defaultTemplateStyle?: "plain" | "qr";
  publicUrl?: string;
};

export function CustomerBentoLabelTile({
  customerId,
  customerCode,
  customerName,
  popName,
  portLabel,
  odpName,
  defaultTemplateStyle = "plain",
  publicUrl,
}: CustomerBentoLabelTileProps) {
  const { t } = useTranslate();
  const [selectedVariant, setSelectedVariant] = useState<"plain" | "qr">(defaultTemplateStyle);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setSelectedVariant(defaultTemplateStyle);
  }, [defaultTemplateStyle]);

  const cleanPopName = useMemo(() => {
    return (popName || "POP").trim().toUpperCase();
  }, [popName]);

  const cleanCid = useMemo(() => {
    return (customerCode || "CSC-XXXX").replace(/^CID:\s*/i, "").trim().toUpperCase();
  }, [customerCode]);

  useEffect(() => {
    let cancelled = false;

    async function generatePreview() {
      setGenerating(true);
      try {
        let qrDataUrl: string | undefined;
        if (selectedVariant === "qr") {
          const href = publicUrl || buildCustomerQrHref({ customerId });
          qrDataUrl = await QRCodeLib.toDataURL(href, {
            margin: 0,
            width: 140,
            errorCorrectionLevel: "M",
            color: { dark: "#020617", light: "#FFFFFF" },
          });
        }

        const payload: PatchCordLabelPayload = {
          popName: cleanPopName,
          customerCode: cleanCid,
          customerId,
          customerName: customerName || undefined,
          portLabel: portLabel || undefined,
          odpName: odpName || "ODP",
          qrDataUrl,
          variant: selectedVariant,
        };

        const dataUrl = await buildPatchCordLabelPngDataUrl(payload);
        if (!cancelled) setPreviewDataUrl(dataUrl);
      } catch {
        if (!cancelled) setPreviewDataUrl("");
      } finally {
        if (!cancelled) setGenerating(false);
      }
    }

    void generatePreview();
    return () => {
      cancelled = true;
    };
  }, [customerId, cleanCid, cleanPopName, customerName, portLabel, odpName, selectedVariant, publicUrl]);

  async function handleDownloadPng() {
    if (!previewDataUrl) return;
    setDownloadingPng(true);
    try {
      const link = document.createElement("a");
      link.href = previewDataUrl;
      const cidSlug = cleanCid.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
      link.download = `label-patchcord-${cidSlug}-${selectedVariant}.png`;
      link.click();
      toast.success(t("detailPage.customerTile.labelPngDownloaded"));
    } catch (err) {
      toast.error((err as Error).message || t("detailPage.customerTile.labelDownloadFailed"));
    } finally {
      setDownloadingPng(false);
    }
  }

  async function handleDownloadPdf() {
    setDownloadingPdf(true);
    try {
      let qrDataUrl: string | undefined;
      if (selectedVariant === "qr") {
        const href = publicUrl || buildCustomerQrHref({ customerId });
        qrDataUrl = await QRCodeLib.toDataURL(href, {
          margin: 0,
          width: 140,
          errorCorrectionLevel: "M",
          color: { dark: "#020617", light: "#FFFFFF" },
        });
      }

      const payload: PatchCordLabelPayload = {
        popName: cleanPopName,
        customerCode: cleanCid,
        customerId,
        customerName: customerName || undefined,
        portLabel: portLabel || undefined,
        odpName: odpName || "ODP",
        qrDataUrl,
        variant: selectedVariant,
      };

      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      await drawPatchCordLabelPdf(doc, [payload]);
      const cidSlug = cleanCid.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
      doc.save(`label-patchcord-${cidSlug}-${selectedVariant}.pdf`);
      toast.success(t("detailPage.customerTile.labelPdfReady"));
    } catch (err) {
      toast.error((err as Error).message || t("detailPage.customerTile.labelPdfFailed"));
    } finally {
      setDownloadingPdf(false);
    }
  }

  function handleCopyLink() {
    const url = publicUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.success(t("detailPage.customerTile.profileLinkCopiedToast"));
    setTimeout(() => setCopiedLink(false), 2000);
  }

  return (
    <Card className="flex h-full flex-col justify-between rounded-2xl border-border/60 shadow-xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none">
      <CardContent className="p-5 sm:p-6 space-y-4 flex flex-col justify-between h-full">
        {/* Header & Variant Switcher */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-border/40 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <QrCode className="size-4 text-primary" />
              <span>{t("detailPage.customerTile.labelTitle")}</span>
            </div>
            <Badge variant="outline" className="text-xs font-medium">
              2-Panel 720×220
            </Badge>
          </div>

          {/* Switcher Variant */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {t("detailPage.customerTile.labelVariant")}
            </span>
            <div className="inline-flex items-center rounded-lg border border-border/60 bg-muted/30 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSelectedVariant("plain")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] uppercase transition-colors ${
                  selectedVariant === "plain"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Plain
              </button>
              <button
                type="button"
                onClick={() => setSelectedVariant("qr")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] uppercase transition-colors ${
                  selectedVariant === "qr"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <QrCode className="size-3" />
                QR Code
              </button>
            </div>
          </div>

          {/* Preview Container Double-Bezel */}
          <div className="relative flex min-h-[110px] w-full items-center justify-center rounded-xl border border-border/50 bg-muted/15 p-2 shadow-2xs">
            {generating ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-6">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>{t("detailPage.customerTile.generatingPreview")}</span>
              </div>
            ) : previewDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewDataUrl}
                alt="Customer Patch Cord Label Preview"
                className="w-full h-auto rounded-lg border border-border/60 shadow-xs object-contain"
              />
            ) : (
              <span className="text-xs text-muted-foreground py-6">{t("detailPage.ui.previewUnavailable")}</span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2 border-t border-border/30">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPng}
              disabled={generating || downloadingPng || !previewDataUrl}
              className="h-8 rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
            >
              {downloadingPng ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Download className="mr-1.5 size-3.5 text-primary" />
              )}
              PNG
            </Button>

            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={generating || downloadingPdf}
              className="h-8 rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
            >
              {downloadingPdf ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <FileDown className="mr-1.5 size-3.5" />
              )}
              {t("detailPage.customerTile.printPdf")}
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopyLink}
            className="w-full h-7 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {copiedLink ? (
              <>
                <Check className="mr-1.5 size-3 text-emerald-500" />
                {t("detailPage.customerTile.linkCopied")}
              </>
            ) : (
              <>
                <Copy className="mr-1.5 size-3" />
                {t("detailPage.customerTile.copyProfileLink")}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

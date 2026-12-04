"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { Eye, ImageUp, QrCode, RefreshCw, Save } from "lucide-react";

import { ResponseDialog } from "@/components/response-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
// ponytail: Card imports removed — now uses Double-Bezel pattern directly
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import {
  buildPatchCordLabelPngDataUrl,
  buildQrLabelPngDataUrl,
  clearQrLabelLogoCache,
  loadQrLabelLogoDataUrl,
  loadQrLabelSettings,
  type QrLabelSettings,
} from "@/lib/qr-label";
import { useTranslate, type TFn } from "@/lib/use-locale";

type UploadResult = {
  id: string;
  attachment_id?: string | null;
  original_name?: string | null;
  mime_type?: string | null;
};

type QrLabelSettingsPanelProps = {
  token?: string | null;
};

export function QrLabelSettingsPanel({ token }: QrLabelSettingsPanelProps) {
  const { t } = useTranslate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [setting, setSetting] = useState<QrLabelSettings | null>(null);
  const [logoPreviewDataUrl, setLogoPreviewDataUrl] = useState("");
  const [labelPreviewDataUrl, setLabelPreviewDataUrl] = useState("");
  const [patchCordPreviewDataUrl, setPatchCordPreviewDataUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [cropSourceDataUrl, setCropSourceDataUrl] = useState("");
  const [cropPreviewDataUrl, setCropPreviewDataUrl] = useState("");
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [successTitle, setSuccessTitle] = useState("");
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<"device" | "patch_cord">("device");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError("");
      try {
        const [nextSetting, logoDataUrl] = await Promise.all([
          loadQrLabelSettings(token),
          loadQrLabelLogoDataUrl(token).catch(() => ""),
        ]);
        if (cancelled) return;
        setSetting(nextSetting);
        setLogoPreviewDataUrl(logoDataUrl);
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;

    async function buildPreview() {
      try {
        const qrDataUrl = await QRCode.toDataURL("https://syntrix-one.vercel.app/field/odp/sample", {
          width: 360,
          margin: 2,
          errorCorrectionLevel: "H",
        });
        const dataUrl = await buildQrLabelPngDataUrl({
          deviceName: "ODP-XXX-01.01",
          deviceCode: "INV-XXXX/XX/XXX/0001",
          deviceType: "ODP",
          popName: "POP XXX | KODE",
          projectName: "NAMA PROJECT",
          tenantName: "NAMA TENANT",
          qrDataUrl,
          logoDataUrl: logoPreviewDataUrl || undefined,
          footerText: setting?.footer_text || undefined,
          validationDate: "DD/MM/YYYY",
          templateStyle: setting?.device_template_style || "default",
        });
        if (!cancelled) setLabelPreviewDataUrl(dataUrl);
      } catch {
        if (!cancelled) setLabelPreviewDataUrl("");
      }

      try {
        const patchCordDataUrl = await buildPatchCordLabelPngDataUrl({
          popName: "POP XXX",
          customerCode: "CSC-XXXX/0001",
          customerName: "NAMA PELANGGAN",
          portLabel: "PORT XX",
          odpName: "ODP-XXX-01.01",
          customerId: "sample-customer-id",
          variant: setting?.customer_patch_cord_style === "qr" ? "qr" : "plain",
        });
        if (!cancelled) setPatchCordPreviewDataUrl(patchCordDataUrl);
      } catch {
        if (!cancelled) setPatchCordPreviewDataUrl("");
      }
    }

    if (!loading) void buildPreview();
    return () => {
      cancelled = true;
    };
  }, [loading, logoPreviewDataUrl, setting?.footer_text, setting?.device_template_style, setting?.customer_patch_cord_style]);

  useEffect(() => {
    if (!cropSourceDataUrl) {
      setCropPreviewDataUrl("");
      return;
    }

    let cancelled = false;
    cropImageDataUrl(cropSourceDataUrl, cropZoom, cropOffsetX, cropOffsetY)
      .then((dataUrl) => {
        if (!cancelled) setCropPreviewDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setCropPreviewDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [cropOffsetX, cropOffsetY, cropSourceDataUrl, cropZoom]);

  async function reloadSettings() {
    clearQrLabelLogoCache();
    const [nextSetting, logoDataUrl] = await Promise.all([
      loadQrLabelSettings(token),
      loadQrLabelLogoDataUrl(token).catch(() => ""),
    ]);
    setSetting(nextSetting);
    setLogoPreviewDataUrl(logoDataUrl);
  }

  async function handleFile(file: File | null) {
    setError("");
    setSuccess("");

    if (!file) {
      setSelectedFile(null);
      setCropSourceDataUrl("");
      setCropPreviewDataUrl("");
      await reloadSettings().catch(() => undefined);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setSelectedFile(null);
      setError(t("qrLabel.error.imageRequired"));
      return;
    }

    const dataUrl = await fileToDataUrl(file, t);
    setSelectedFile(null);
    setCropSourceDataUrl(dataUrl);
    setCropZoom(1);
    setCropOffsetX(0);
    setCropOffsetY(0);
    setLogoPreviewDataUrl(dataUrl);
  }

  async function handleApplyCrop() {
    if (!cropSourceDataUrl) return;
    setError("");
    setSuccess("");
    try {
      const croppedDataUrl = await cropImageDataUrl(cropSourceDataUrl, cropZoom, cropOffsetX, cropOffsetY, t);
      const croppedFile = await dataUrlToFile(croppedDataUrl, "qr-label-logo.png");
      setSelectedFile(croppedFile);
      setLogoPreviewDataUrl(croppedDataUrl);
      setCropSourceDataUrl("");
      setCropPreviewDataUrl("");
    } catch (err) {
      setError((err as Error).message || t("qrLabel.error.cropFailed"));
    }
  }

  function handleCancelCrop() {
    setSelectedFile(null);
    setCropSourceDataUrl("");
    setCropPreviewDataUrl("");
    void reloadSettings().catch(() => undefined);
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      let logoAttachmentId = normalizeNullableSettingValue(setting?.qr_logo_attachment_id);
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("file_category", "image");
        formData.append("entity_type", "qr_label_setting");
        formData.append("is_public", "false");

        const upload = await apiFetch<{ data: UploadResult }>("/attachments/upload", {
          method: "POST",
          token: token || undefined,
          body: formData,
        });
        logoAttachmentId = upload.data.id;
      }

      const response = await apiFetch<{ data: QrLabelSettings }>("/qr-label-settings", {
        method: "PATCH",
        token: token || undefined,
        body: {
          qr_logo_attachment_id: logoAttachmentId,
          footer_text: setting?.footer_text || "Scan QR untuk membuka detail/validasi Device",
          device_template_style: setting?.device_template_style || "default",
          customer_patch_cord_style: setting?.customer_patch_cord_style || "plain",
          is_active: true,
        },
      });

      clearQrLabelLogoCache();
      setSetting(response.data);
      setSelectedFile(null);
      setCropSourceDataUrl("");
      setCropPreviewDataUrl("");
      await reloadSettings();
      const message = selectedFile
        ? t("qrLabel.toast.logoUploaded")
        : t("qrLabel.toast.saved");
      setSuccess(message);
      setSuccessTitle(t("qrLabel.dialog.savedTitle"));
      setSuccessDialogOpen(true);
    } catch (err) {
      setError((err as Error).message || t("qrLabel.error.saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function handleResetLogo() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch<{ data: QrLabelSettings }>("/qr-label-settings", {
        method: "PATCH",
        token: token || undefined,
        body: {
          reset_logo: true,
          // ponytail: default footer copy is persisted data (never localized) to keep API payload stable across locale toggle
          footer_text: setting?.footer_text || "Scan QR untuk membuka detail/validasi Device",
          device_template_style: setting?.device_template_style || "default",
          customer_patch_cord_style: setting?.customer_patch_cord_style || "plain",
          is_active: true,
        },
      });
      clearQrLabelLogoCache();
      setSetting(response.data);
      setSelectedFile(null);
      setCropSourceDataUrl("");
      setCropPreviewDataUrl("");
      await reloadSettings();
      const message = t("qrLabel.toast.logoReset");
      setSuccess(message);
      setSuccessTitle(t("qrLabel.dialog.resetTitle"));
      setSuccessDialogOpen(true);
    } catch (err) {
      setError((err as Error).message || t("qrLabel.error.resetFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="rounded-[1.5rem] border border-border/40 bg-muted/10 p-1 shadow-2xs dark:bg-white/[0.01]">
        <div className="rounded-[calc(1.5rem-0.25rem)] border border-border/60 bg-card">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/40 p-5 pb-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                {t("qrLabel.eyebrow")}
              </p>
              <h2 className="mt-0.5 flex items-center gap-2 text-base font-semibold text-foreground">
                <QrCode className="size-4 text-primary" />
                {t("qrLabel.title")}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("qrLabel.description")}
              </p>
            </div>
            <Badge variant="secondary" className="text-xs font-medium">
              {t("qrLabel.badge")}
            </Badge>
          </div>
          <div className="grid min-w-0 gap-6 p-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
          <div className="min-w-0 space-y-5">
            {loading ? (
              <div role="status" aria-label={t("qrLabel.loading")} className="space-y-5">
                <span className="sr-only">{t("qrLabel.loading")}</span>
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-muted/15 px-4 py-3 shadow-2xs">
                  <Skeleton className="size-2 rounded-full" />
                  <Skeleton className="h-3 w-20 rounded" />
                  <Skeleton className="h-3 w-40 rounded" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-40 rounded" />
                  <Skeleton className="h-3 w-full max-w-md rounded" />
                  <Skeleton className="h-3 w-2/3 rounded" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-1.5">
                      <Skeleton className="h-3 w-24 rounded" />
                      <Skeleton className="h-9 w-full rounded-xl" />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {!loading ? (
              <>
                {/* Status Aktif */}
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-muted/15 px-4 py-3 text-sm shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-semibold text-foreground">{t("qrLabel.logoActive")}</span>
                  </div>
                  <Separator orientation="vertical" className="h-4" />
                  <span className="truncate text-xs text-muted-foreground">
                    {cropSourceDataUrl ? t("qrLabel.awaitingCrop") : selectedFile?.name || setting?.qr_logo_original_name || t("qrLabel.defaultLogo")}
                  </span>
                  {setting?.updated_at ? (
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                      {t("qrLabel.update", { time: new Date(setting.updated_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) })}
                    </span>
                  ) : null}
                  {cropSourceDataUrl ? (
                    <Badge variant="destructive" className="ml-auto shrink-0 text-xs font-medium">
                      {t("qrLabel.unsavedBadge")}
                    </Badge>
                  ) : null}
                </div>

                {/* Mobile Preview Toggle */}
                <div className="xl:hidden">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-center gap-2 rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                    onClick={() => setMobilePreviewOpen((v) => !v)}
                  >
                    <Eye className="size-3.5" />
                    {mobilePreviewOpen ? t("qrLabel.closePreview") : t("qrLabel.openPreview")}
                  </Button>
                  {mobilePreviewOpen ? (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-muted-foreground">{t("qrLabel.previewLabel")}</p>
                        <div className="flex items-center gap-1 rounded-xl border border-border/40 bg-muted/20 p-0.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={previewTab === "device" ? "default" : "ghost"}
                            className="h-6 rounded-lg px-2 text-xs font-medium"
                            onClick={() => setPreviewTab("device")}
                          >
                            {t("qrLabel.previewDeviceTab")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={previewTab === "patch_cord" ? "default" : "ghost"}
                            className="h-6 rounded-lg px-2 text-xs font-medium"
                            onClick={() => setPreviewTab("patch_cord")}
                          >
                            {t("qrLabel.previewPatchCordTab")}
                          </Button>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-2xl border border-border/60 bg-white p-3 shadow-2xs">
                        {previewTab === "device" ? (
                          labelPreviewDataUrl ? (
                            <Image
                              src={labelPreviewDataUrl}
                              alt={t("qrLabel.previewAlt")}
                              width={900}
                              height={450}
                              unoptimized
                              className="h-auto w-full rounded-xl"
                            />
                          ) : (
                            <div className="flex aspect-[2/1] items-center justify-center text-xs text-muted-foreground">{t("qrLabel.previewUnavailable")}</div>
                          )
                        ) : (
                          patchCordPreviewDataUrl ? (
                            <Image
                              src={patchCordPreviewDataUrl}
                              alt="Patch Cord Preview"
                              width={720}
                              height={220}
                              unoptimized
                              className="h-auto w-full rounded-xl"
                            />
                          ) : (
                            <div className="flex aspect-[72/22] items-center justify-center text-xs text-muted-foreground">{t("qrLabel.previewUnavailable")}</div>
                          )
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Upload Zone */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
                  onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
                  onDrop={(e) => { e.preventDefault(); setDragActive(false); void handleFile(e.dataTransfer.files?.[0] || null); }}
                  className={[
                    "flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none",
                    dragActive ? "border-primary bg-primary/5 text-primary" : "border-border/60 hover:border-primary/50 hover:bg-muted/15",
                    saving ? "pointer-events-none opacity-50" : "",
                  ].join(" ")}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleFile(e.target.files?.[0] || null)}
                    disabled={saving}
                  />
                  <div className="mb-2 rounded-xl border border-border/50 bg-muted/40 p-2.5 shadow-2xs">
                    <ImageUp className="size-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">{t("qrLabel.uploadTitle")}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("qrLabel.uploadHint")}
                  </p>
                  {selectedFile ? (
                    <Badge variant="secondary" className="mt-2.5 text-xs font-medium">
                      {t("qrLabel.fileBadge", { name: selectedFile.name })}
                    </Badge>
                  ) : null}
                </div>

                {/* Crop Controls */}
                {cropSourceDataUrl ? (
                  <div className="rounded-2xl border border-border/60 bg-muted/10 p-4 shadow-2xs">
                    <p className="mb-3 text-xs font-medium font-semibold text-muted-foreground">{t("qrLabel.cropTitle")}</p>
                    <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white shadow-2xs">
                        {cropPreviewDataUrl ? (
                          <Image src={cropPreviewDataUrl} alt={t("qrLabel.cropPreviewAlt")} width={512} height={512} unoptimized className="h-full w-full object-contain" />
                        ) : (
                          <span className="text-xs text-muted-foreground">{t("qrLabel.processing")}</span>
                        )}
                      </div>
                      <div className="space-y-3.5">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("qrLabel.cropHint")}
                        </p>
                        <CropRange id="qr-logo-crop-zoom" label={t("qrLabel.cropZoom")} min={1} max={3} step={0.05} value={cropZoom} valueLabel={`${cropZoom.toFixed(2)}x`} onChange={setCropZoom} />
                        <CropRange id="qr-logo-crop-x" label={t("qrLabel.cropX")} min={-100} max={100} step={1} value={cropOffsetX} valueLabel={`${cropOffsetX}`} onChange={setCropOffsetX} />
                        <CropRange id="qr-logo-crop-y" label={t("qrLabel.cropY")} min={-100} max={100} step={1} value={cropOffsetY} valueLabel={`${cropOffsetY}`} onChange={setCropOffsetY} />
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void handleApplyCrop()}
                            disabled={saving || !cropPreviewDataUrl}
                            className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                          >
                            {t("qrLabel.applyCrop")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleCancelCrop}
                            disabled={saving}
                            className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                          >
                            {t("qrLabel.cancel")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Template Selection Section */}
                <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/10 p-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span className="text-xs font-semibold text-foreground">
                      {t("qrLabel.templateSectionTitle")}
                    </span>
                  </div>

                  {/* Device Template */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      {t("qrLabel.deviceTemplateLabel")}
                    </Label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <Button
                        type="button"
                        variant={setting?.device_template_style === "default" || (!setting?.device_template_style) ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSetting((prev) => ({ ...(prev || {}), device_template_style: "default" }))}
                        disabled={saving}
                        className="h-auto justify-start rounded-xl p-2.5 text-left transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold">
                            {t("qrLabel.deviceTemplateDefault")}
                          </p>
                          <p className="text-[10px] text-muted-foreground opacity-80">
                            900×450 · Clean White
                          </p>
                        </div>
                      </Button>
                      <Button
                        type="button"
                        variant={setting?.device_template_style === "hazard" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSetting((prev) => ({ ...(prev || {}), device_template_style: "hazard" }))}
                        disabled={saving}
                        className="h-auto justify-start rounded-xl p-2.5 text-left transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold">
                            {t("qrLabel.deviceTemplateHazard")}
                          </p>
                          <p className="text-[10px] text-muted-foreground opacity-80">
                            900×450 · Hazard Stripe
                          </p>
                        </div>
                      </Button>
                      <Button
                        type="button"
                        variant={setting?.device_template_style === "hazard_compact" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSetting((prev) => ({ ...(prev || {}), device_template_style: "hazard_compact" }))}
                        disabled={saving}
                        className="h-auto justify-start rounded-xl p-2.5 text-left transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold">
                            Hazard Box
                          </p>
                          <p className="text-[10px] text-muted-foreground opacity-80">
                            1024×725 · 8 Label/A4
                          </p>
                        </div>
                      </Button>
                    </div>
                  </div>

                  {/* Customer Patch Cord Template */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      {t("qrLabel.patchCordTemplateLabel")}
                    </Label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        type="button"
                        variant={setting?.customer_patch_cord_style !== "qr" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSetting((prev) => ({ ...(prev || {}), customer_patch_cord_style: "plain" }))}
                        disabled={saving}
                        className="h-auto justify-start rounded-xl p-2.5 text-left transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold">
                            {t("qrLabel.patchCordTemplatePlain")}
                          </p>
                          <p className="text-[10px] text-muted-foreground opacity-80">
                            2-Panel · Text Only
                          </p>
                        </div>
                      </Button>
                      <Button
                        type="button"
                        variant={setting?.customer_patch_cord_style === "qr" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSetting((prev) => ({ ...(prev || {}), customer_patch_cord_style: "qr" }))}
                        disabled={saving}
                        className="h-auto justify-start rounded-xl p-2.5 text-left transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold">
                            {t("qrLabel.patchCordTemplateQr")}
                          </p>
                          <p className="text-[10px] text-muted-foreground opacity-80">
                            2-Panel · Scannable QR
                          </p>
                        </div>
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Footer Text */}
                <div className="space-y-1.5">
                  <Label htmlFor="qr-footer-text" className="text-xs font-medium text-muted-foreground">
                    {t("qrLabel.footerLabel")}
                  </Label>
                  <Input
                    id="qr-footer-text"
                    value={setting?.footer_text || ""}
                    onChange={(e) => setSetting((prev) => ({ ...(prev || {}), footer_text: e.target.value }))}
                    placeholder={t("qrLabel.footerPlaceholder")}
                    disabled={saving}
                    className="h-9 rounded-xl border-border/60 bg-card text-xs shadow-2xs"
                  />
                  <p className="font-mono text-[10px] text-muted-foreground">{t("qrLabel.footerHint")}</p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saving || loading || Boolean(cropSourceDataUrl)}
                    className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                  >
                    <Save className="mr-2 size-3.5" />
                    {saving ? t("qrLabel.saving") : t("qrLabel.save")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleResetLogo()}
                    disabled={saving || loading}
                    className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                  >
                    <RefreshCw className="mr-2 size-3.5" />
                    {t("qrLabel.resetLogo")}
                  </Button>
                </div>

                {/* Error/Success */}
                {error ? (
                  <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
                    {error}
                  </div>
                ) : null}
                {success ? (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
                    {success}
                  </div>
                ) : null}
              </>
            ) : null}
          </div>

          {/* Desktop Preview */}
          <div className="hidden min-w-0 space-y-3 xl:sticky xl:top-4 xl:block xl:self-start">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">{t("qrLabel.previewDesktopTitle")}</p>
              <div className="flex items-center gap-1 rounded-xl border border-border/40 bg-muted/20 p-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={previewTab === "device" ? "default" : "ghost"}
                  className="h-6 rounded-lg px-2 text-xs font-medium"
                  onClick={() => setPreviewTab("device")}
                >
                  {t("qrLabel.previewDeviceTab")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewTab === "patch_cord" ? "default" : "ghost"}
                  className="h-6 rounded-lg px-2 text-xs font-medium"
                  onClick={() => setPreviewTab("patch_cord")}
                >
                  {t("qrLabel.previewPatchCordTab")}
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border/60 bg-white p-3.5 shadow-xs">
              {previewTab === "device" ? (
                labelPreviewDataUrl ? (
                  <Image
                    src={labelPreviewDataUrl}
                    alt={t("qrLabel.previewAlt")}
                    width={900}
                    height={450}
                    unoptimized
                    className="h-auto w-full max-w-full rounded-xl"
                  />
                ) : (
                  <div className="flex aspect-[2/1] items-center justify-center text-xs text-muted-foreground">
                    {t("qrLabel.previewUnavailable")}
                  </div>
                )
              ) : (
                patchCordPreviewDataUrl ? (
                  <Image
                    src={patchCordPreviewDataUrl}
                    alt="Patch Cord Preview"
                    width={720}
                    height={220}
                    unoptimized
                    className="h-auto w-full max-w-full rounded-xl"
                  />
                ) : (
                  <div className="flex aspect-[72/22] items-center justify-center text-xs text-muted-foreground">
                    {t("qrLabel.previewUnavailable")}
                  </div>
                )
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("qrLabel.previewCaption")}
            </p>
          </div>
        </div>
      </div>
    </div>

      <ResponseDialog
        open={successDialogOpen}
        title={successTitle}
        description={success}
        variant="success"
        actionLabel={t("qrLabel.ok")}
        onOpenChange={setSuccessDialogOpen}
        onAction={() => setSuccessDialogOpen(false)}
      />
    </>
  );
}

function fileToDataUrl(file: File, t: TFn) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(t("qrLabel.error.readFile")));
    reader.readAsDataURL(file);
  });
}

function CropRange({
  id,
  label,
  min,
  max,
  step,
  value,
  valueLabel,
  onChange,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  valueLabel: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
          {label}
        </Label>
        <span className="font-mono text-[10px] tabular-nums font-semibold">{valueLabel}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer accent-primary"
      />
    </div>
  );
}

// ponytail: t optional — the preview-rebuild call site discards errors, so it skips t and avoids t in effect deps
function loadImageElement(src: string, t?: TFn) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(t ? t("qrLabel.error.loadImage") : "Failed to load logo preview."));
    image.src = src;
  });
}

async function cropImageDataUrl(src: string, zoom: number, offsetX: number, offsetY: number, t?: TFn) {
  const image = await loadImageElement(src, t);
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (!naturalWidth || !naturalHeight) throw new Error(t ? t("qrLabel.error.invalidSize") : "Invalid logo size.");

  const outputSize = 512;
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const context = canvas.getContext("2d");
  if (!context) throw new Error(t ? t("qrLabel.error.cropUnsupported") : "This browser does not support logo cropping.");

  const normalizedZoom = Math.max(1, zoom);
  const cropSize = Math.max(1, Math.min(naturalWidth, naturalHeight) / normalizedZoom);
  const maxShiftX = Math.max(0, (naturalWidth - cropSize) / 2);
  const maxShiftY = Math.max(0, (naturalHeight - cropSize) / 2);
  const centerX = naturalWidth / 2 + (clamp(offsetX, -100, 100) / 100) * maxShiftX;
  const centerY = naturalHeight / 2 + (clamp(offsetY, -100, 100) / 100) * maxShiftY;
  const sourceX = clamp(centerX - cropSize / 2, 0, naturalWidth - cropSize);
  const sourceY = clamp(centerY - cropSize / 2, 0, naturalHeight - cropSize);

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, outputSize, outputSize);
  context.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, outputSize, outputSize);

  return canvas.toDataURL("image/png");
}

async function dataUrlToFile(dataUrl: string, filename: string) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], filename, { type: "image/png" });
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeNullableSettingValue(value?: string | null) {
  const text = String(value || "").trim();
  if (!text || text.toLowerCase() === "null" || text.toLowerCase() === "undefined") return null;
  return text;
}

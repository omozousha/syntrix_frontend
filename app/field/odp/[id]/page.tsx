"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowDown, ArrowRight, Download, ExternalLink, MapPin, Navigation, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api";
import { buildQrFallbackDisplay } from "@/lib/display-adapters/qr-fallback-display-adapter";
import { useTranslate } from "@/lib/use-locale";

type DeviceQrContext = {
  id: string;
  device_name?: string | null;
  device_type_key?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  pop?: {
    id?: string | null;
    pop_id?: string | null;
    pop_code?: string | null;
    pop_name?: string | null;
  } | null;
  tenant?: {
    id?: string | null;
    tenant_code?: string | null;
    tenant_name?: string | null;
  } | null;
  old_device_name?: string | null;
};

const SYNTRIX_ONE_SCHEME = "io.syntrixone.app://field/odp";
const APK_DOWNLOAD_URL = "https://od.lk/fl/OTRfMTcyOTg2MDBf";

export default function OdpPublicGuestPortalPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "").trim();
  const { t } = useTranslate();
  const [device, setDevice] = useState<DeviceQrContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadMessage, setLoadMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "details">("overview");

  const appOpenHref = useMemo(
    () => `${SYNTRIX_ONE_SCHEME}/${encodeURIComponent(id)}`,
    [id],
  );
  const display = useMemo(() => buildQrFallbackDisplay(device, loading), [device, loading]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    async function loadDeviceContext() {
      setLoading(true);
      setLoadMessage("");
      try {
        const result = await apiFetch<{ data?: DeviceQrContext }>(`/public/qr/devices/${encodeURIComponent(id)}`);
        if (cancelled) return;
        setDevice(result.data || null);
        if (!result.data) {
          setLoadMessage(t("fieldQr.notFoundOrArchived"));
        }
      } catch {
        if (!cancelled) {
          setLoadMessage(t("fieldQr.loadFailed"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDeviceContext();
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  function openSyntrixOne() {
    window.location.href = appOpenHref;
  }

  function scrollToDetails() {
    const el = document.getElementById("device-details-panel");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
    setActiveTab("details");
  }

  return (
    <main className="min-h-dvh bg-background text-foreground antialiased selection:bg-primary/20 pb-6 sm:pb-8">
      <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        {/* Header Bar - Solid backdrop for clean scroll overlay */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/95 p-3.5 sm:px-6 shadow-sm sticky top-2 z-30">
          <div className="flex items-center gap-3">
            <div className="flex size-9 sm:size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary shadow-2xs">
              <QrCode className="size-4 sm:size-5" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-bold tracking-tight text-foreground">{t("fieldQr.portalTitle")}</p>
              <p className="text-xs font-medium text-muted-foreground">{t("fieldQr.portalSub")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-medium border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              {t("fieldQr.guestAccessBadge")}
            </Badge>
          </div>
        </header>

        {/* SPA Mobile View Tab Navigation Bar */}
        <div className="block lg:hidden sticky top-16 z-20">
          <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "overview" | "details")} className="w-full">
            <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl bg-card/95 p-1 border border-border/60 shadow-xs">
              <TabsTrigger value="overview" className="rounded-lg font-mono text-[11px] uppercase tracking-wider font-semibold data-[state=active]:bg-background data-[state=active]:shadow-2xs flex items-center justify-center gap-1.5">
                <QrCode className="size-3.5" />
                <span>{t("fieldQr.tabOverview")}</span>
              </TabsTrigger>
              <TabsTrigger value="details" className="rounded-lg font-mono text-[11px] uppercase tracking-wider font-semibold data-[state=active]:bg-background data-[state=active]:shadow-2xs flex items-center justify-center gap-1.5">
                <span>{t("fieldQr.tabDetail")}</span>
                <span className="relative flex size-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full size-2 bg-primary"></span>
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Main Layout Grid */}
        <div className="grid flex-1 items-start gap-4 sm:gap-6 lg:grid-cols-12">
          {/* Left Column: Hero & Actions (7 cols on Desktop) */}
          <div className={`space-y-4 sm:space-y-6 lg:col-span-7 ${activeTab === "overview" ? "block" : "hidden lg:block"}`}>
            <div className="rounded-2xl border border-border/60 bg-card p-5 sm:p-8 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-xs font-medium">
                  {t("fieldQr.assetIdBadge")}
                </Badge>
                <Badge variant="outline" className="text-xs font-medium">
                  {t("fieldQr.publicReaderBadge")}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
                {t("fieldQr.heroTitle")}
              </h1>

              <p className="text-xs sm:text-base leading-relaxed text-muted-foreground">
                {t("fieldQr.heroDescLead")} <strong>{t("fieldQr.heroDescGuest")}</strong>. {t("fieldQr.heroDescTail")}
              </p>

              {/* Primary Call To Actions */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <Button
                  type="button"
                  size="lg"
                  onClick={openSyntrixOne}
                  className="h-11 rounded-full bg-primary px-6 text-xs sm:text-sm font-semibold text-primary-foreground shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none hover:bg-primary/90"
                >
                  <Smartphone className="mr-2 size-4" />
                  {t("fieldQr.openInApp")}
                  <ArrowRight className="ml-2 size-4" />
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="h-11 rounded-full border-border/60 bg-background/50 px-6 text-xs sm:text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none hover:bg-muted/20"
                  onClick={() => {
                    window.location.href = APK_DOWNLOAD_URL;
                  }}
                >
                  <Download className="mr-2 size-4 text-primary" />
                  {t("fieldQr.downloadApk")}
                </Button>
              </div>

              {/* Subtle Mobile Text Link to Details */}
              <div className="block lg:hidden pt-2 border-t border-border/30">
                <button
                  type="button"
                  onClick={scrollToDetails}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-primary hover:underline focus:outline-none"
                >
                  <span>{t("fieldQr.viewSpecsLink")}</span>
                  <ArrowDown className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Navigation Card if coordinates are present */}
            {device?.latitude != null && device?.longitude != null ? (
              <Card className="rounded-2xl border border-border/60 bg-card shadow-xs p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground">
                  <Navigation className="size-4 text-primary" />
                  <span>{t("fieldQr.navTitle")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${device.latitude},${device.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-4 text-xs font-mono font-medium text-foreground transition-[color,background-color,border-color,box-shadow,transform] duration-200 hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                  >
                    <MapPin className="size-3.5 text-primary" />
                    Google Maps (<span className="tabular-nums">{device.latitude.toFixed(4)}, {device.longitude.toFixed(4)}</span>)
                  </a>
                  <a
                    href={`https://waze.com/ul?ll=${device.latitude},${device.longitude}&navigate=yes`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-4 text-xs font-mono font-medium text-foreground transition-[color,background-color,border-color,box-shadow,transform] duration-200 hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                  >
                    <Navigation className="size-3.5 text-sky-500" />
                    {t("fieldQr.openWaze")}
                  </a>
                </div>
              </Card>
            ) : null}

            {/* Guest Portal Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <SafetyPoint title={t("fieldQr.point1Title")} description={t("fieldQr.point1Desc")} />
              <SafetyPoint title={t("fieldQr.point2Title")} description={t("fieldQr.point2Desc")} />
              <SafetyPoint title={t("fieldQr.point3Title")} description={t("fieldQr.point3Desc")} />
            </div>
          </div>

          {/* Right Column: Device QR Info Panel (5 cols on Desktop) */}
          <div id="device-details-panel" className={`lg:col-span-5 scroll-mt-28 ${activeTab === "details" ? "block" : "hidden lg:block"}`}>
            <Card className="rounded-2xl border border-border/60 bg-card shadow-xs">
              <CardHeader className="border-b border-border/40 bg-muted/10 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary shadow-2xs">
                    <ShieldCheck className="size-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base sm:text-lg font-bold tracking-tight">{t("fieldQr.tabDetail")}</CardTitle>
                    <CardDescription className="text-xs">
                      {loading ? t("fieldQr.loadingData") : t("fieldQr.registeredInfo")}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="space-y-2.5">
                  <InfoRow label={t("fieldQr.rowDeviceType")} value={display.deviceType} loading={loading} />
                  <InfoRow label={t("fieldQr.rowDeviceName")} value={display.deviceName} loading={loading} />
                  <InfoRow label={t("fieldQr.rowConnectedPop")} value={display.pop} loading={loading} />
                  <InfoRow label={t("fieldQr.rowTenant")} value={display.tenant} loading={loading} />
                </div>

                {loadMessage ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed font-medium text-amber-600 dark:text-amber-400">
                    {loadMessage}
                  </div>
                ) : null}

                <div className="rounded-xl border border-border/50 bg-muted/30 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  {t("fieldQr.editPromptLead")} <strong>Syntrix-One</strong> {t("fieldQr.editPromptTail")}
                </div>

                <div className="space-y-2">
                  <Button
                    type="button"
                    className="w-full justify-between h-10 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none hover:bg-primary/90"
                    onClick={openSyntrixOne}
                  >
                    <span>{t("fieldQr.openInAppShort")}</span>
                    <ExternalLink className="size-4" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between h-10 rounded-xl border-border/60 bg-background/50 px-4 text-xs font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none hover:bg-muted/20"
                    onClick={() => {
                      window.location.href = APK_DOWNLOAD_URL;
                    }}
                  >
                    <span>{t("fieldQr.downloadApkAndroid")}</span>
                    <Download className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}

function SafetyPoint({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-2xs space-y-1">
      <p className="text-xs font-medium font-semibold text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

function InfoRow({ label, value, loading = false }: { label: string; value: string; loading?: boolean }) {
  return (
    <div className="rounded-xl border border-border/50 bg-muted/15 p-3 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="h-4 w-32 rounded-md bg-muted/40" />
      ) : (
        <p className="text-xs font-semibold font-mono tabular-nums text-foreground break-words">{value}</p>
      )}
    </div>
  );
}

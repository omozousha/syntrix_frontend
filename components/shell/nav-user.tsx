"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bell, Check, ChevronDown, Clock, Inbox, LogOut, MailOpen, Moon, Sun, User } from "lucide-react";
import { toast } from "sonner";
import type { SessionUser } from "@/lib/session";
import { useTheme } from "@/lib/use-theme";
import { ResponseDialog } from "@/components/response-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { API_BASE_URL, apiFetch } from "@/lib/api";
import { formatRoleLabel, normalizeRole } from "@/lib/domain-formatters";
import { getRegionLabel } from "@/lib/relation-labels";
import { mapValidationStatus } from "@/lib/validation-status";
import { useSession } from "@/components/session-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LocaleToggle } from "@/components/shell/locale-toggle";
import { useTranslate } from "@/lib/use-locale";
import type { MessageKey } from "@/lib/locales";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const AVATAR_CACHE_PREFIX = "syntrix_avatar_cache";
const NOTIFICATION_POLL_INTERVAL_MS = 20_000;
const LOGOUT_DIALOG_INTERVAL_MS = 5000;
const REQUESTS_PATH = "/requests";
const avatarBlobUrlCache = new Map<string, string>();

type ValidationRequestNotificationItem = {
  id: string;
  request_id?: string | null;
  current_status?: string | null;
  region_id?: string | null;
  payload_snapshot?: {
    source?: string | null;
    operation?: string | null;
    resource_label?: string | null;
    device?: Record<string, unknown> | null;
    resource?: Record<string, unknown> | null;
  } | null;
  updated_at?: string | null;
  unread?: boolean;
  urgent?: boolean;
  age_minutes?: number;
};

type ValidationNotificationResponse = {
  data?: {
    unread_count?: number;
    items?: ValidationRequestNotificationItem[];
  };
};

type NotificationDigestResponse = {
  data?: {
    window?: "daily" | "weekly";
    pending_total?: number;
    unread_total?: number;
    urgent_total?: number;
    new_in_window?: number;
    updated_in_window?: number;
  };
};

type RegionOption = {
  id: string;
  label: string;
};

export function NavUser({ me, onLogout }: { me: SessionUser; onLogout: () => void }) {
  const router = useRouter();
  const { token } = useSession();
  const { t } = useTranslate();
  const normalizedRole = normalizeRole(me.role);
  const canReviewValidation = normalizedRole === "adminregion" || normalizedRole === "superadmin";
  const { theme: currentTheme, setTheme: setThemePreference } = useTheme();
  const [avatarUrl, setAvatarUrl] = useState("");
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notifications, setNotifications] = useState<ValidationRequestNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestWindow, setDigestWindow] = useState<"daily" | "weekly">("daily");
  const [digest, setDigest] = useState<NotificationDigestResponse["data"] | null>(null);
  const [regionOptions, setRegionOptions] = useState<RegionOption[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>("");
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const seenUnreadIdsRef = useRef<Set<string>>(new Set());
  const firstNotificationLoadRef = useRef(true);
  const logoutTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAvatar() {
      const localCache = getCachedAvatarDataUrl(me.app_user.id);
      if (localCache) {
        setAvatarUrl(localCache);
      }

      const attachmentId =
        me.app_user.avatar_attachment_id ||
        (me.app_user as { metadata?: { avatar_attachment_id?: string | null } }).metadata?.avatar_attachment_id;
      if (!attachmentId) {
        if (!localCache) setAvatarUrl("");
        return;
      }

      const cached = avatarBlobUrlCache.get(attachmentId);
      if (cached) {
        setAvatarUrl(cached);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/attachments/${attachmentId}/preview`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          if (!cancelled) setAvatarUrl("");
          return;
        }

        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        avatarBlobUrlCache.set(attachmentId, objectUrl);
        if (!cancelled) setAvatarUrl(objectUrl);
      } catch {
        if (!cancelled) setAvatarUrl("");
      }
    }

    void loadAvatar();

    return () => {
      cancelled = true;
    };
  }, [me.app_user, token]);

  function handleLogout() {
    if (logoutLoading) return;
    setLogoutDialogOpen(true);
    setLogoutLoading(true);
    logoutTimerRef.current = window.setTimeout(() => {
      onLogout();
    }, LOGOUT_DIALOG_INTERVAL_MS);
  }

  useEffect(() => {
    return () => {
      if (logoutTimerRef.current) {
        window.clearTimeout(logoutTimerRef.current);
      }
    };
  }, []);

  const initials = getInitials(me.app_user.full_name);
  const notificationCount = unreadCount;
  const notificationQueueLabel = useMemo(() => {
    if (normalizedRole === "superadmin") return t("nav.queueSuperadmin");
    if (normalizedRole === "adminregion") return t("nav.queueAdminRegion");
    return t("nav.notification");
  }, [normalizedRole, t]);
  const scopedRegionIds = useMemo(() => me.app_user.user_region_scopes?.map((item) => item.region_id).filter(Boolean) || [], [me.app_user.user_region_scopes]);

  useEffect(() => {
    if (!canReviewValidation) return;
    let cancelled = false;
    async function loadRegions() {
      try {
        const payload = await apiFetch<{ data?: Array<{ id: string; region_name?: string | null; region_id?: string | null }> }>("/regions?page=1&limit=200", { token });
        if (cancelled) return;
        const options = (payload.data || [])
          .filter((row) => normalizedRole === "superadmin" || scopedRegionIds.includes(row.id))
          .map((row) => ({
            id: row.id,
            label: getRegionLabel({ relation: row, fallback: row.region_id }),
          }));
        setRegionOptions(options);
      } catch {
        if (!cancelled) setRegionOptions([]);
      }
    }
    void loadRegions();
    return () => {
      cancelled = true;
    };
  }, [canReviewValidation, token, normalizedRole, scopedRegionIds]);

  useEffect(() => {
    if (!canReviewValidation) return;
    let cancelled = false;

    async function loadNotifications() {
      if (!cancelled) setNotificationLoading(true);
      try {
        const query = new URLSearchParams({ limit: "10" });
        if (selectedRegionId) query.set("region_id", selectedRegionId);
        const result = await apiFetch<ValidationNotificationResponse>(`/validation-requests/notifications?${query.toString()}`, { token });
        if (cancelled) return;

        const rows = result.data?.items || [];
        const unreadRows = rows.filter((row) => row.unread);
        const unread = Number(result.data?.unread_count || 0);
        setNotifications(unreadRows);
        setUnreadCount(unread);

        const nextUnreadIds = new Set(unreadRows.map((row) => String(row.id)));
        if (firstNotificationLoadRef.current) {
          firstNotificationLoadRef.current = false;
          seenUnreadIdsRef.current = nextUnreadIds;
          return;
        }

        const newlyArrived = unreadRows.filter((row) => !seenUnreadIdsRef.current.has(String(row.id)));
        if (newlyArrived.length) {
          const latest = newlyArrived[0];
          const urgentLabel = latest.urgent ? ` ${t("nav.urgentSuffix")}` : "";
          const copy = getNotificationCopy(latest, normalizedRole, t);
          const showToast = copy.variant === "warning" || latest.urgent ? toast.warning : toast.success;
          showToast(`${copy.toastTitle}${urgentLabel}`, {
            description: [copy.targetName, copy.stageLabel].filter(Boolean).join(" - "),
            action: {
              label: t("nav.open"),
              onClick: () => router.push(REQUESTS_PATH),
            },
          });
        }
        seenUnreadIdsRef.current = new Set([...seenUnreadIdsRef.current, ...nextUnreadIds]);
      } catch {
        // keep header stable
      } finally {
        if (!cancelled) setNotificationLoading(false);
      }
    }

    void loadNotifications();
    const timer = window.setInterval(() => {
      void loadNotifications();
    }, NOTIFICATION_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [token, canReviewValidation, router, normalizedRole, selectedRegionId, t]);

  useEffect(() => {
    if (!canReviewValidation) return;
    let cancelled = false;
    async function loadDigest() {
      if (!cancelled) setDigestLoading(true);
      try {
        const query = new URLSearchParams({ window: digestWindow });
        if (selectedRegionId) query.set("region_id", selectedRegionId);
        const result = await apiFetch<NotificationDigestResponse>(`/validation-requests/notifications/digest?${query.toString()}`, { token });
        if (cancelled) return;
        setDigest(result.data || null);
      } catch {
        if (!cancelled) setDigest(null);
      } finally {
        if (!cancelled) setDigestLoading(false);
      }
    }
    void loadDigest();
    return () => {
      cancelled = true;
    };
  }, [canReviewValidation, token, digestWindow, selectedRegionId]);

  async function markOneAsRead(requestId: string) {
    try {
      await apiFetch(`/validation-requests/notifications/${requestId}/read`, { method: "POST", token });
      setNotifications((prev) => prev.filter((item) => item.id !== requestId));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      seenUnreadIdsRef.current.delete(requestId);
    } catch {
      // noop
    }
  }

  async function markAllAsRead() {
    try {
      await apiFetch("/validation-requests/notifications/read-all", {
        method: "POST",
        token,
        body: selectedRegionId ? { region_id: selectedRegionId } : {},
      });
      setNotifications([]);
      setUnreadCount(0);
      seenUnreadIdsRef.current.clear();
      toast.success(t("nav.toastReadAll"));
    } catch {
      toast.error(t("nav.toastReadAllFailed"));
    }
  }

  return (
    <div className="flex w-auto shrink-0 items-center justify-end gap-1.5 sm:gap-2">
      <LocaleToggle />

      {canReviewValidation ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="icon" className="relative size-9">
              <Bell className="size-4" />
              {notificationCount > 0 ? (
                <span className="absolute -right-1 -top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 font-mono text-xs font-semibold tabular-nums text-destructive-foreground">
                  {notificationCount > 9 ? "9+" : notificationCount}
                </span>
              ) : null}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[calc(100vw-1rem)] max-w-80 rounded-2xl border border-border/40 bg-muted/10 p-1.5 shadow-xs dark:bg-white/[0.02]">
            <div className="overflow-hidden rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-popover shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
            <DropdownMenuLabel className="flex items-center justify-between px-2.5 py-2">
              <span className="text-xs font-medium text-muted-foreground">{t("nav.requestInbox")}</span>
              <Badge variant="outline" className="text-xs font-medium">{notificationQueueLabel}</Badge>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="space-y-2 px-2 pb-1">
              <div className="flex items-center gap-1">
                <Button type="button" variant={digestWindow === "daily" ? "default" : "outline"} size="sm" className="h-7 text-xs font-medium" onClick={() => setDigestWindow("daily")}>
                  {t("nav.24h")}
                </Button>
                <Button type="button" variant={digestWindow === "weekly" ? "default" : "outline"} size="sm" className="h-7 text-xs font-medium" onClick={() => setDigestWindow("weekly")}>
                  {t("nav.7d")}
                </Button>
              </div>
              {regionOptions.length ? (
                <Select value={selectedRegionId || "all"} onValueChange={(value) => setSelectedRegionId(value === "all" ? "" : value)}>
                  <SelectTrigger size="sm" className="h-8 min-h-8 w-full rounded-lg border-border/60 bg-background text-xs">
                    <SelectValue placeholder={t("nav.allRegions")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("nav.allRegions")}</SelectItem>
                    {regionOptions.map((region) => (
                      <SelectItem key={region.id} value={region.id}>
                        {region.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <div className="rounded-xl border border-border/60 bg-muted/20 p-2 shadow-2xs">
                {digestLoading ? (
                  <span className="text-[11px] text-muted-foreground">{t("nav.loadingSummary")}</span>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <span className="flex items-center gap-1.5 text-[11px]">
                      <Inbox className="size-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("nav.inbox")}</span>
                      <span className="ml-auto font-mono font-medium tabular-nums">{digest?.pending_total ?? 0}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px]">
                      <MailOpen className="size-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("nav.unread")}</span>
                      <span className="ml-auto font-mono font-medium tabular-nums">{digest?.unread_total ?? 0}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px]">
                      <AlertTriangle className="size-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("nav.urgent")}</span>
                      <span className="ml-auto font-mono font-medium tabular-nums">{digest?.urgent_total ?? 0}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px]">
                      <Clock className="size-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("nav.update")}</span>
                      <span className="ml-auto font-mono font-medium tabular-nums">{digest?.updated_in_window ?? 0}</span>
                    </span>
                  </div>
                )}
              </div>
              <div className="rounded-md border border-dashed bg-background/80 p-2 text-[11px] text-muted-foreground">
                {t("nav.broadcastPlaceholder")}
              </div>
            </div>
            {notificationCount > 0 ? (
              <div className="px-2 pb-1">
                <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => void markAllAsRead()}>
                  {t("nav.markAllRead")}
                </Button>
              </div>
            ) : null}
            <ScrollArea className="max-h-80">
              <div className="space-y-1 p-1">
                {notificationLoading ? (
                  <p className="px-2 py-1 text-xs text-muted-foreground">{t("nav.loadingNotification")}</p>
                ) : notifications.length ? (
                  notifications.map((item) => {
                    const mappedStatus = mapValidationStatus(item.current_status);
                    const copy = getNotificationCopy(item, normalizedRole, t);
                    return (
                      <DropdownMenuItem
                        key={item.id}
                        className={`relative flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-border/60 bg-background p-2 shadow-2xs transition-[color,background-color,border-color,box-shadow,transform] duration-200 hover:bg-muted/40 hover:shadow-xs ${
                          item.unread ? "border-primary/25" : ""
                        }`}
                        onClick={() => {
                          void markOneAsRead(item.id);
                          router.push(REQUESTS_PATH);
                        }}
                      >
                        {item.unread ? <span className="absolute bottom-2 left-1 top-2 w-[2px] rounded-full bg-primary" aria-hidden="true" /> : null}
                        <div className="flex w-full items-center justify-between gap-2">
                          <Badge variant="outline" className="h-4 max-w-[150px] px-1.5 text-xs font-medium">
                            <span className="truncate">{copy.requestType}</span>
                          </Badge>
                          <Badge variant="outline" className={`text-xs font-medium ${mappedStatus.className}`}>
                            {mappedStatus.label}
                          </Badge>
                        </div>
                        <span className="line-clamp-1 text-xs font-semibold tracking-tight">
                          {copy.title}
                          {item.urgent ? <span className="ml-1 font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">URGENT</span> : null}
                        </span>
                        <span className="line-clamp-1 text-[11px] text-muted-foreground">
                          {copy.targetName || t("nav.assetRelated")} - {copy.stageLabel}
                        </span>
                        <div className="mt-0.5 flex w-full items-center justify-between gap-2">
                          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                            {formatDateTime(item.updated_at)}
                            {item.age_minutes ? ` - ${formatAge(item.age_minutes)}` : ""}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-5 rounded-full px-2 text-xs text-muted-foreground transition-transform duration-200 hover:text-foreground active:translate-y-px motion-reduce:transform-none"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              void markOneAsRead(item.id);
                            }}
                          >
                            <Check className="mr-1 size-2.5" />
                            {t("nav.read")}
                          </Button>
                        </div>
                      </DropdownMenuItem>
                    );
                  })
                ) : (
                  <p className="px-2 py-1 text-xs text-muted-foreground">{t("nav.noNewNotification")}</p>
                )}
              </div>
            </ScrollArea>
            <div className="border-t border-border/60">
              <DropdownMenuItem
                className="cursor-pointer rounded-b-2xl py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/50 focus:bg-muted/50"
                onClick={() => router.push(REQUESTS_PATH)}
              >
                {t("nav.openRequests")}
              </DropdownMenuItem>
            </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      <NavUserAccountMenu
        me={me}
        avatarUrl={avatarUrl}
        initials={initials}
        currentTheme={currentTheme}
        onProfile={() => router.push("/profile")}
        onSetTheme={setThemePreference}
        onLogout={handleLogout}
      />
      <ResponseDialog
        open={logoutDialogOpen}
        title={t("nav.logoutTitle")}
        description={t("nav.logoutDesc")}
        variant="info"
        loading={logoutLoading}
        showAction={false}
        onOpenChange={(open) => {
          if (logoutLoading) return;
          setLogoutDialogOpen(open);
        }}
      />
    </div>
  );
}

function NavUserAccountMenu({
  me,
  avatarUrl,
  initials,
  currentTheme,
  onProfile,
  onSetTheme,
  onLogout,
}: {
  me: SessionUser;
  avatarUrl: string;
  initials: string;
  currentTheme: "light" | "dark" | "system";
  onProfile: () => void;
  onSetTheme: (theme: "light" | "dark" | "system") => void;
  onLogout: () => void;
}) {
  const { t } = useTranslate();
  const themeOptions: { value: "light" | "dark" | "system"; label: string; icon: typeof Sun }[] = [
    { value: "system", label: t("nav.systemTheme"), icon: Sun },
    { value: "light", label: t("nav.lightTheme"), icon: Sun },
    { value: "dark", label: t("nav.darkTheme"), icon: Moon },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-9 w-auto rounded-full pl-1 pr-3 py-1 shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none hover:bg-muted/30 focus-visible:ring-ring/45 active:translate-y-px motion-reduce:transform-none">
          <Avatar className="size-7 border border-border/40">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={me.app_user.full_name} /> : null}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[150px] truncate text-left text-xs font-semibold sm:inline">{me.app_user.full_name}</span>
          <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[calc(100vw-1rem)] max-w-64">
        <DropdownMenuLabel className="space-y-1">
          <div className="flex items-center gap-2">
            <Avatar className="size-8">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt={me.app_user.full_name} /> : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <p className="truncate text-sm font-medium">{me.app_user.full_name}</p>
          </div>
          <p className="truncate text-xs text-muted-foreground">{me.app_user.email}</p>
          <Badge variant="outline" className="mt-1">
            {formatRoleLabel(me.role)}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onProfile} className="cursor-pointer">
          <User className="mr-2 size-4" />
          {t("nav.profile")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-[11px] text-muted-foreground">{t("nav.theme")}</DropdownMenuLabel>
        {themeOptions.map((opt) => {
          const Icon = opt.icon;
          return (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => onSetTheme(opt.value)}
              className="cursor-pointer"
            >
              <Icon className="mr-2 size-4" />
              <span className="flex-1">{opt.label}</span>
              {currentTheme === opt.value ? <Check className="size-3.5 text-primary" /> : null}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onLogout} className="cursor-pointer text-destructive focus:text-destructive">
          <LogOut className="mr-2 size-4" />
          {t("nav.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatAge(ageMinutes: number) {
  if (ageMinutes < 60) return `${ageMinutes}m`;
  const hours = Math.floor(ageMinutes / 60);
  const minutes = ageMinutes % 60;
  if (hours < 24) return `${hours}j ${minutes}m`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}h ${remHours}j`;
}

function getNotificationCopy(
  item: ValidationRequestNotificationItem,
  role: string,
  t: TFn,
) {
  const requestType = getNotificationRequestType(item, t);
  const targetName = getNotificationTargetName(item);
  const stageLabel = getNotificationStageLabel(item.current_status, role, t);
  const title = targetName ? `${requestType}: ${targetName}` : requestType;
  const isWarning = String(item.current_status || "").startsWith("rejected");

  return {
    requestType,
    targetName,
    title,
    stageLabel,
    toastTitle: isWarning
      ? t("nav.requestTypeFollowUp", { requestType })
      : t("nav.requestTypeArrived", { requestType }),
    variant: isWarning ? ("warning" as const) : ("success" as const),
  };
}

function getNotificationRequestType(item: ValidationRequestNotificationItem, t: TFn) {
  const source = String(item.payload_snapshot?.source || "").trim();
  if (source === "adminregion-create-device") return t("nav.createDeviceRequest");
  if (
    source === "adminregion-create-resource" ||
    source === "adminregion-update-resource" ||
    source === "adminregion-archive-resource"
  ) {
    return t("nav.assetRequest", {
      operation: getOperationLabel(item.payload_snapshot?.operation, t),
      resource: item.payload_snapshot?.resource_label || t("nav.assetLabel"),
    });
  }
  return t("nav.fieldValidationRequest");
}

function getNotificationTargetName(item: ValidationRequestNotificationItem) {
  const payload = item.payload_snapshot || {};
  const device = payload.device || {};
  const resource = payload.resource || {};
  const fieldValidation = (payload as { field_validation?: Record<string, unknown> | null }).field_validation || {};
  return pickText(
    device.device_name,
    device.new_device_name,
    device.device_id,
    fieldValidation.new_device_name,
    fieldValidation.old_device_name,
    fieldValidation.inventory_id,
    resource.device_name,
    resource.pop_name,
    resource.route_name,
    resource.project_name,
    resource.name,
    payload.resource_label,
  );
}

function getNotificationStageLabel(status: string | null | undefined, role: string, t: TFn) {
  if (status === "ongoing_validated") return role === "adminregion" ? t("nav.stageAwaitAdminRegion") : t("nav.stageInAdminRegion");
  if (status === "pending_async") return role === "superadmin" ? t("nav.stageAwaitSuperadmin") : t("nav.stageInSuperadmin");
  if (status === "rejected_by_adminregion") return t("nav.stageRejectedAdminRegion");
  if (status === "rejected_by_superadmin") return t("nav.stageRejectedSuperadmin");
  if (status === "validated") return t("nav.stageValidated");
  return t("nav.stageAwaitReview");
}

function getOperationLabel(operation: string | null | undefined, t: TFn) {
  if (operation === "update") return t("nav.opUpdate");
  if (operation === "archive") return t("nav.opArchive");
  if (operation === "delete") return t("nav.opDelete");
  return t("nav.opCreate");
}

function pickText(...values: unknown[]) {
  for (const value of values) {
    if (value === null || value === undefined) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}

function getInitials(fullName: string) {
  return fullName
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function getAvatarCacheKey(userId: string) {
  return `${AVATAR_CACHE_PREFIX}:${userId}`;
}

function getCachedAvatarDataUrl(userId: string) {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(getAvatarCacheKey(userId)) || "";
}

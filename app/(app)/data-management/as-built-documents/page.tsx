"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCcw } from "lucide-react";
import { AppLoading } from "@/components/app-loading-new";
import { useSession } from "@/components/session-context";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { API_BASE_URL, apiFetch, type PaginatedResponse, type RegionsListResponse } from "@/lib/api";
import { useTranslate, type TFn } from "@/lib/use-locale";
import { getRegionLabel } from "@/lib/relation-labels";

type AsBuiltDocumentRow = {
  id: string;
  document_id?: string | null;
  region_id?: string | null;
  project_id?: string | null;
  route_id?: string | null;
  start_device_id?: string | null;
  end_device_id?: string | null;
  title: string;
  revision_code?: string | null;
  status?: string | null;
  primary_format?: string | null;
  generated_at?: string | null;
  prepared_by_name?: string | null;
  checked_by_name?: string | null;
  approved_by_name?: string | null;
  created_by_user_id?: string | null;
  attachment_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type ProjectLookupItem = {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
};

type RouteLookupItem = {
  id: string;
  route_id?: string | null;
  route_name?: string | null;
};

type DeviceLookupItem = {
  id: string;
  device_id?: string | null;
  device_name?: string | null;
  device_type_key?: string | null;
};

function statusOptions(t: TFn) {
  return [
    { value: "__all__", label: t("asBuiltDocs.allStatus") },
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
    { value: "superseded", label: "Superseded" },
    { value: "archived", label: "Archived" },
  ];
}

function formatOptions(t: TFn) {
  return [
    { value: "__all__", label: t("asBuiltDocs.allFormats") },
    { value: "svg", label: "SVG" },
    { value: "png", label: "PNG" },
    { value: "pdf", label: "PDF" },
    { value: "json", label: "JSON" },
  ];
}

export default function AsBuiltDocumentsPage() {
  const { t, locale } = useTranslate();
  const searchParams = useSearchParams();
  const { token, me } = useSession();
  const requestedRegionId = searchParams.get("region_id") || "__all__";
  const scopedRegionId = me.role !== "admin" ? me.app_user.default_region_id || "" : "";
  const isRegionScoped = Boolean(scopedRegionId);
  const initialRegionId = scopedRegionId || requestedRegionId || "__all__";
  const initialProjectId = searchParams.get("project_id") || "";
  const initialRouteId = searchParams.get("route_id") || "";
  const initialStartDeviceId = searchParams.get("start_device_id") || "";
  const initialEndDeviceId = searchParams.get("end_device_id") || "";
  const [rows, setRows] = useState<AsBuiltDocumentRow[]>([]);
  const [regions, setRegions] = useState<RegionsListResponse["data"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [regionId, setRegionId] = useState(initialRegionId);
  const [status, setStatus] = useState("__all__");
  const [format, setFormat] = useState("__all__");
  const [projectId, setProjectId] = useState(initialProjectId);
  const [routeId, setRouteId] = useState(initialRouteId);
  const [startDeviceId, setStartDeviceId] = useState(initialStartDeviceId);
  const [endDeviceId, setEndDeviceId] = useState(initialEndDeviceId);
  const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [routeOptions, setRouteOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [deviceOptions, setDeviceOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionTarget, setActionTarget] = useState<{
    row: AsBuiltDocumentRow;
    nextStatus: "published" | "superseded" | "archived";
  } | null>(null);
  const effectiveRegionId = isRegionScoped ? scopedRegionId : regionId;

  useEffect(() => {
    if (!isRegionScoped || regionId === scopedRegionId) return;
    setRegionId(scopedRegionId);
    setPage(1);
  }, [isRegionScoped, regionId, scopedRegionId]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const payload = await apiFetch<RegionsListResponse>("/regions?page=1&limit=200", { token });
        if (cancelled) return;
        setRegions(payload.data || []);
      } catch {
        if (!cancelled) setRegions([]);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const suffix = effectiveRegionId !== "__all__" ? `&region_id=${encodeURIComponent(effectiveRegionId)}` : "";
      try {
        const [projects, routes, devices] = await Promise.all([
          apiFetch<PaginatedResponse<ProjectLookupItem>>(`/projects?page=1&limit=300${suffix}`, { token }),
          apiFetch<PaginatedResponse<RouteLookupItem>>(`/routes?page=1&limit=300${suffix}`, { token }),
          apiFetch<PaginatedResponse<DeviceLookupItem>>(`/devices?page=1&limit=300${suffix}`, { token }),
        ]);
        if (cancelled) return;
        setProjectOptions((projects.data || []).map((item) => ({
          value: item.id,
          label: `${item.project_name || t("asBuiltDocs.projectUnavailable")}`,
        })));
        setRouteOptions((routes.data || []).map((item) => ({
          value: item.id,
          label: `${item.route_name || item.route_id || t("asBuiltDocs.routeUnavailable")}`,
        })));
        setDeviceOptions((devices.data || []).map((item) => ({
          value: item.id,
          label: `${item.device_name || item.device_id || t("asBuiltDocs.deviceUnavailable")} (${item.device_type_key || "-"})`,
        })));
      } catch {
        if (!cancelled) {
          setProjectOptions([]);
          setRouteOptions([]);
          setDeviceOptions([]);
        }
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [effectiveRegionId, token]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      setError("");
      setActionError("");
      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(limit));
        if (q.trim()) params.set("q", q.trim());
        if (effectiveRegionId !== "__all__") params.set("region_id", effectiveRegionId);
        if (status !== "__all__") params.set("status", status);
        if (format !== "__all__") params.set("primary_format", format);
        if (projectId.trim()) params.set("project_id", projectId.trim());
        if (routeId.trim()) params.set("route_id", routeId.trim());
        if (startDeviceId.trim()) params.set("start_device_id", startDeviceId.trim());
        if (endDeviceId.trim()) params.set("end_device_id", endDeviceId.trim());
        const payload = await apiFetch<PaginatedResponse<AsBuiltDocumentRow>>(`/asBuiltDocuments?${params.toString()}`, { token });
        if (cancelled) return;
        setRows(payload.data || []);
        setTotal(payload.meta?.total || 0);
      } catch (err) {
        if (cancelled) return;
        setRows([]);
        setTotal(0);
        setError((err as Error).message || t("asBuiltDocs.loadFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [token, page, limit, q, effectiveRegionId, status, format, projectId, routeId, startDeviceId, endDeviceId, refreshNonce]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const regionNameMap = useMemo(() => {
    const map = new Map<string, string>();
    regions.forEach((item) => map.set(item.id, item.region_name));
    return map;
  }, [regions]);
  const regionOptions = useMemo(() => {
    if (isRegionScoped) {
      return [{ value: scopedRegionId, label: regionNameMap.get(scopedRegionId) || t("asBuiltDocs.selectRegion") }];
    }
    return [{ value: "__all__", label: t("asBuiltDocs.allRegions") }, ...regions.map((item) => ({ value: item.id, label: `${item.region_name} (${item.region_id})` }))];
  }, [isRegionScoped, regionNameMap, regions, scopedRegionId, t]);
  const projectFilterOptions = useMemo(() => withSelectedFallback(projectOptions, projectId, "Project", t), [projectOptions, projectId, t]);
  const routeFilterOptions = useMemo(() => withSelectedFallback(routeOptions, routeId, "Route", t), [routeOptions, routeId, t]);
  const deviceFilterOptions = useMemo(() => withSelectedFallback(deviceOptions, startDeviceId, "Device", t), [deviceOptions, startDeviceId, t]);
  const endDeviceFilterOptions = useMemo(() => withSelectedFallback(deviceOptions, endDeviceId, "Device", t), [deviceOptions, endDeviceId, t]);
  const asBuiltWorkspaceHref = useMemo(() => {
    const params = new URLSearchParams();
    if (effectiveRegionId !== "__all__") params.set("region_id", effectiveRegionId);
    if (projectId.trim()) params.set("project_id", projectId.trim());
    if (routeId.trim()) params.set("route_id", routeId.trim());
    if (startDeviceId.trim()) params.set("start_device_id", startDeviceId.trim());
    if (endDeviceId.trim()) params.set("end_device_id", endDeviceId.trim());
    const query = params.toString();
    return `/data-management/as-built${query ? `?${query}` : ""}`;
  }, [effectiveRegionId, endDeviceId, projectId, routeId, startDeviceId]);

  function buildRegenerateHref(row: AsBuiltDocumentRow) {
    const params = new URLSearchParams();
    if (row.region_id) params.set("region_id", row.region_id);
    if (row.project_id) params.set("project_id", row.project_id);
    if (row.route_id) params.set("route_id", row.route_id);
    if (row.start_device_id) params.set("start_device_id", row.start_device_id);
    if (row.end_device_id) params.set("end_device_id", row.end_device_id);
    const query = params.toString();
    return `/data-management/as-built${query ? `?${query}` : ""}`;
  }

  async function handleDownload(row: AsBuiltDocumentRow) {
    if (!row.attachment_id) return;
    try {
      const response = await fetch(`${API_BASE_URL}/attachments/${row.attachment_id}/download`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error(t("asBuiltDocs.downloadFailed", { status: response.status }));
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const ext = (row.primary_format || "bin").toLowerCase();
      anchor.href = url;
      anchor.download = `${(row.document_id || row.id || "as-built").trim()}.${ext}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  function handleResetFilters() {
    setQ("");
    setRegionId(isRegionScoped ? scopedRegionId : "__all__");
    setStatus("__all__");
    setFormat("__all__");
    setProjectId("");
    setRouteId("");
    setStartDeviceId("");
    setEndDeviceId("");
    setPage(1);
  }

  async function handleStatusActionConfirm() {
    if (!actionTarget) return;
    setUpdatingStatus(true);
    setActionError("");
    setActionSuccess("");
    try {
      const payload: Record<string, unknown> = {
        status: actionTarget.nextStatus,
      };

      if (actionTarget.nextStatus === "published") {
        if (!actionTarget.row.checked_by_name?.trim()) payload.checked_by_name = me.app_user.full_name || me.app_user.email;
        if (!actionTarget.row.approved_by_name?.trim()) payload.approved_by_name = me.app_user.full_name || me.app_user.email;
      }

      await apiFetch(`/asBuiltDocuments/${encodeURIComponent(actionTarget.row.id)}`, {
        method: "PATCH",
        token,
        body: payload,
      });

      setActionTarget(null);
      setActionSuccess(t("asBuiltDocs.statusChanged", {
        id: actionTarget.row.document_id || actionTarget.row.id,
        status: actionTarget.nextStatus,
      }));
      setRefreshNonce((prev) => prev + 1);
    } catch (err) {
      setActionError((err as Error).message || t("asBuiltDocs.statusChangeFailed"));
    } finally {
      setUpdatingStatus(false);
    }
  }

  function canShowAction(currentStatus: string | undefined | null, nextStatus: "published" | "superseded" | "archived") {
    const statusValue = String(currentStatus || "").toLowerCase();
    if (nextStatus === "published") return statusValue === "draft";
    if (nextStatus === "superseded") return statusValue === "published";
    if (nextStatus === "archived") return statusValue === "draft" || statusValue === "published" || statusValue === "superseded";
    return false;
  }

  function renderDocumentActions(row: AsBuiltDocumentRow, compact = false) {
    return (
      <div className={compact ? "grid grid-cols-2 gap-1.5" : "flex flex-wrap gap-1.5"}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={compact ? "w-full" : undefined}
          disabled={!row.attachment_id}
          onClick={() => {
            void handleDownload(row);
          }}
        >
          <Download className="mr-1 size-4" />
          {t("evidenceCheck.download")}
        </Button>
        <Button asChild type="button" size="sm" variant="outline" className={compact ? "w-full" : undefined}>
          <Link href={buildRegenerateHref(row)}>
            <RefreshCcw className="mr-1 size-4" />
            {t("asBuiltDocs.action.regenerate")}
          </Link>
        </Button>
        {canShowAction(row.status, "published") ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className={compact ? "w-full" : undefined}
            onClick={() => setActionTarget({ row, nextStatus: "published" })}
          >
            {t("asBuiltDocs.action.publish")}
          </Button>
        ) : null}
        {canShowAction(row.status, "superseded") ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={compact ? "w-full" : undefined}
            onClick={() => setActionTarget({ row, nextStatus: "superseded" })}
          >
            {t("asBuiltDocs.action.supersede")}
          </Button>
        ) : null}
        {canShowAction(row.status, "archived") ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={compact ? "w-full" : undefined}
            onClick={() => setActionTarget({ row, nextStatus: "archived" })}
          >
            {t("asBuiltDocs.action.archive")}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <ScrollArea className="scroll-area-block h-full min-h-0 w-full">
      <div className="space-y-4 pr-3">
        <section className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">{t("sidebar.asBuiltDocuments")}</h2>
          <p className="text-sm text-muted-foreground">{t("asBuiltDocs.description")}</p>
        </section>

        <Card>
          <CardContent className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{t("asBuiltDocs.generateTitle")}</p>
              <p className="text-xs text-muted-foreground">
                {t("asBuiltDocs.generateDesc")}
              </p>
            </div>
            <Button asChild type="button" className="w-full lg:w-auto">
              <Link href={asBuiltWorkspaceHref}>{t("asBuiltDocs.openWorkspace")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="px-4 py-3">
            <p className="text-sm font-semibold">{t("asBuiltDocs.snapshotTitle")}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("asBuiltDocs.snapshotDesc")}
            </p>
          </CardContent>
        </Card>

        {isRegionScoped ? (
          <div className="rounded-md border bg-muted/20 px-3 py-2">
            <p className="text-xs font-semibold text-muted-foreground">{t("asBuiltDocs.regionalScope")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("asBuiltDocs.regionScopeDesc", { region: regionNameMap.get(scopedRegionId) || t("asBuiltDocs.regionFallback") })}
            </p>
          </div>
        ) : null}

        <Card>
          <CardHeader className="px-4 py-3">
            <CardTitle className="text-base">{t("asBuiltDocs.filters")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 px-4 pb-4 pt-0">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
            <Input
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder={t("asBuiltDocs.searchPlaceholder")}
            />
            <Combobox
              value={regionId}
              onValueChange={(value) => {
                setRegionId(value || "__all__");
                setPage(1);
              }}
              options={regionOptions}
              placeholder={t("asBuiltDocs.selectRegion")}
              searchPlaceholder={t("asBuiltDocs.searchRegion")}
              disabled={isRegionScoped}
            />
            <Combobox
              value={status}
              onValueChange={(value) => {
                setStatus(value || "__all__");
                setPage(1);
              }}
              options={statusOptions(t)}
              placeholder={t("asBuiltDocs.selectStatus")}
              searchPlaceholder={t("asBuiltDocs.searchStatus")}
            />
            <Combobox
              value={format}
              onValueChange={(value) => {
                setFormat(value || "__all__");
                setPage(1);
              }}
              options={formatOptions(t)}
              placeholder={t("asBuiltDocs.selectFormat")}
              searchPlaceholder={t("asBuiltDocs.searchFormat")}
            />
            <Button type="button" variant="outline" onClick={handleResetFilters}>
              <RefreshCcw className="mr-1 size-4" />
              {t("common.reset")}
            </Button>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
              <Combobox
                value={projectId}
                onValueChange={(value) => {
                  setProjectId(value || "");
                  setPage(1);
                }}
                options={[{ value: "", label: t("asBuiltDocs.allProjects") }, ...projectFilterOptions]}
                placeholder={t("asBuiltDocs.selectProject")}
                searchPlaceholder={t("asBuiltDocs.searchProject")}
              />
              <Combobox
                value={routeId}
                onValueChange={(value) => {
                  setRouteId(value || "");
                  setPage(1);
                }}
                options={[{ value: "", label: t("asBuiltDocs.allRoutes") }, ...routeFilterOptions]}
                placeholder={t("asBuiltDocs.selectRoute")}
                searchPlaceholder={t("asBuiltDocs.searchRoute")}
              />
              <Combobox
                value={startDeviceId}
                onValueChange={(value) => {
                  setStartDeviceId(value || "");
                  setPage(1);
                }}
                options={[{ value: "", label: t("asBuiltDocs.allStartDevice") }, ...deviceFilterOptions]}
                placeholder={t("asBuiltDocs.selectStartDevice")}
                searchPlaceholder={t("asBuiltDocs.searchStartDevice")}
              />
              <Combobox
                value={endDeviceId}
                onValueChange={(value) => {
                  setEndDeviceId(value || "");
                  setPage(1);
                }}
                options={[{ value: "", label: t("asBuiltDocs.allEndDevice") }, ...endDeviceFilterOptions]}
                placeholder={t("asBuiltDocs.selectEndDevice")}
                searchPlaceholder={t("asBuiltDocs.searchEndDevice")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">{t("asBuiltDocs.documentsCount", { count: total.toLocaleString(locale === "en" ? "en-US" : "id-ID") })}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {t("asBuiltDocs.pageOf", { page, total: totalPages })}
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 px-4 pb-4 pt-0">
            {loading ? (
              <DataTableSkeleton
                columnCount={7}
                columnWidths={["w-52", "w-28", "w-16", "w-20", "w-16", "w-32", "w-24"]}
                rowCount={6}
                showCheckbox={false}
                ariaLabel={t("asBuiltDocs.loading")}
              />
            ) : null}
            {!loading && error ? <AppLoading label={error} variant="error" /> : null}
            {!loading && actionSuccess ? <p className="text-sm text-emerald-600">{actionSuccess}</p> : null}
            {!loading && actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
            {!loading && !error ? (
              <div className="space-y-2 lg:hidden">
                {rows.map((row) => (
                  <div key={row.id} className="rounded-md border bg-background p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{row.title || "-"}</p>
                        <p className="truncate text-xs text-muted-foreground">{row.document_id || t("asBuiltDocs.docIdUnavailable")}</p>
                      </div>
                      <Badge variant={row.status === "published" ? "secondary" : "outline"}>{(row.status || "-").toUpperCase()}</Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <DocumentMobileField label={t("asBuiltDocs.colRegion")} value={getRegionLabel({ fallback: row.region_id ? regionNameMap.get(row.region_id) || row.region_id : "", optional: true })} />
                      <DocumentMobileField label={t("asBuiltDocs.colRevision")} value={row.revision_code || "-"} />
                      <DocumentMobileField label={t("asBuiltDocs.colFormat")} value={(row.primary_format || "-").toUpperCase()} />
                      <DocumentMobileField label={t("asBuiltDocs.colGenerated")} value={formatDateTime(row.generated_at || row.created_at, locale)} />
                      <DocumentMobileField label={t("asBuiltDocs.colPrepared")} value={row.prepared_by_name || "-"} className="col-span-2" />
                    </div>
                    <div className="mt-3">{renderDocumentActions(row, true)}</div>
                  </div>
                ))}
                {!rows.length ? (
                  <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                    {t("asBuiltDocs.empty")}
                  </div>
                ) : null}
              </div>
            ) : null}

            {!loading && !error ? (
              <div className="hidden overflow-x-auto rounded-md border lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("asBuiltDocs.colDocument")}</TableHead>
                    <TableHead>{t("asBuiltDocs.colRegion")}</TableHead>
                    <TableHead>{t("asBuiltDocs.colRevision")}</TableHead>
                    <TableHead>{t("asBuiltDocs.colStatus")}</TableHead>
                    <TableHead>{t("asBuiltDocs.colFormat")}</TableHead>
                    <TableHead>{t("asBuiltDocs.colGenerated")}</TableHead>
                    <TableHead>{t("asBuiltDocs.colPrepared")}</TableHead>
                    <TableHead className="w-[320px]">{t("asBuiltDocs.colAction")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{row.title || "-"}</p>
                          <p className="truncate text-xs text-muted-foreground">{row.document_id || t("asBuiltDocs.docIdUnavailable")}</p>
                        </div>
                      </TableCell>
                      <TableCell>{getRegionLabel({ fallback: row.region_id ? regionNameMap.get(row.region_id) || row.region_id : "", optional: true })}</TableCell>
                      <TableCell>{row.revision_code || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={row.status === "published" ? "secondary" : "outline"}>{(row.status || "-").toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{(row.primary_format || "-").toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell>{formatDateTime(row.generated_at || row.created_at, locale)}</TableCell>
                      <TableCell>{row.prepared_by_name || "-"}</TableCell>
                      <TableCell>
                        {renderDocumentActions(row)}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!rows.length ? (
                    <TableRow>
                      <TableCell colSpan={8} className="py-6 text-center text-sm text-muted-foreground">
                        {t("asBuiltDocs.empty")}
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                {t("dataList.prev")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              >
                {t("dataList.next")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <AlertDialog open={Boolean(actionTarget)} onOpenChange={(nextOpen) => (nextOpen ? undefined : setActionTarget(null))}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("asBuiltDocs.confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {actionTarget
                ? t("asBuiltDocs.confirmDesc", {
                    id: actionTarget.row.document_id || actionTarget.row.id,
                    status: actionTarget.nextStatus,
                  })
                : t("asBuiltDocs.confirmFallback")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingStatus}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction disabled={updatingStatus} onClick={() => void handleStatusActionConfirm()}>
              {updatingStatus ? t("dataList.processing") : t("dataList.continue")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ScrollArea>
  );
}

function formatDateTime(value?: string | null, locale = "id") {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DocumentMobileField({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`min-w-0 rounded-md border bg-muted/10 px-2 py-1.5 ${className}`}>
      <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
      <p className="truncate text-xs font-medium">{value}</p>
    </div>
  );
}

function withSelectedFallback(options: Array<{ value: string; label: string }>, value: string, label: string, t: TFn) {
  if (!value.trim() || options.some((option) => option.value === value)) return options;
  return [{ value, label: t("asBuiltDocs.selectedLabel", { label, value: value.slice(0, 8) }) }, ...options];
}

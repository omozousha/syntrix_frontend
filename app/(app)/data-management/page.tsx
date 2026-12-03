"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Cable, Database, FolderKanban, Globe2, MapPin, Network } from "lucide-react";
import { AddDataMenu } from "@/components/add-data-menu";
import { AppLoading } from "@/components/app-loading-new";
import {
  AssetSummaryLoading,
  AssetSummaryStrip,
  DataQualityPanel,
  FocusedRegionCard,
  FocusedRegionSkeleton,
  RegionCardGrid,
  RegionCardGridSkeleton,
} from "@/components/features/data-management/asset-overview";
import { useSession } from "@/components/session-context";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch, type PaginatedResponse, type RegionsListResponse } from "@/lib/api";
import { ASSET_DATA_CATEGORIES, buildCategoryApiPath, deviceTypeKeyToSlug, type DataCategory } from "@/lib/data-management-config";
import { formatDateTime, normalizeRole } from "@/lib/domain-formatters";
import { useTranslate } from "@/lib/use-locale";
import { type MessageKey } from "@/lib/locales";

type GenericItem = {
  id: string;
  updated_at?: string | null;
  created_at?: string | null;
};

type CategorySummary = {
  total: number;
  latestUpdatedAt: string | null;
};

type DeviceTypeCatalog = {
  id: string;
  device_type_key: string;
  device_type_name?: string | null;
  description?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

type CoreStat = {
  key: string;
  label: MessageKey;
  value: number;
  unit?: string;
  caption?: string;
  latestUpdatedAt?: string | null;
};

type RegionCoreSummary = {
  pops: number;
  routes: number;
  routeDistanceMeters: number;
  cableDevices: number;
  projects: number;
  devices: number;
  customers: number;
  popLatestUpdatedAt: string | null;
  deviceLatestUpdatedAt: string | null;
  routeLatestUpdatedAt: string | null;
};

type RegionCategorySummary = Record<string, CategorySummary>;

type DataQualityKpi = {
  key: string;
  label: MessageKey;
  value: number;
  note: MessageKey;
};

type DataQualityIssue = {
  key: string;
  label: MessageKey;
  value: number;
  severity: "high" | "medium" | "low";
  note: MessageKey;
  href: string;
};

type DataQualityIssueGroup = {
  key: string;
  title: MessageKey;
  description: MessageKey;
  issues: DataQualityIssue[];
};

type DataQualityIntegrityIssue = {
  key: string;
  type: string;
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  actionHint: string;
  entityType: string;
  entityId: string;
};

type DataQualityReport = {
  kpis: DataQualityKpi[];
  odpIssues: DataQualityIssue[];
  issueGroups: DataQualityIssueGroup[];
  integrityIssues: DataQualityIntegrityIssue[];
  health: {
    totalIssues: number;
    criticalIssues: number;
    warningIssues: number;
    topologyIssues: number;
    coreIssues: number;
  };
};

type RouteItem = GenericItem & {
  distance_meters?: number | string | null;
};

type DeviceLinkItem = GenericItem & {
  route_id?: string | null;
  cable_device_id?: string | null;
};

type DeviceQualityItem = GenericItem & {
  device_type_key?: string | null;
  validation_status?: string | null;
  validation_date?: string | null;
  last_validation_at?: string | null;
};

type DevicePortQualityItem = GenericItem & {
  region_id?: string | null;
  device_id?: string | null;
  status?: string | null;
  customer_id?: string | null;
  ont_device_id?: string | null;
};

type TopologyIntegrityResponse = {
  data: {
    metrics: {
      overlap_core_conflicts: number;
      orphan_port_connections: number;
      same_device_connections: number;
      cross_region_connections?: number;
      orphan_fiber_cores: number;
      over_capacity_ports: number;
      customer_assigned_to_not_used_ports?: number;
      duplicate_ont_assignments?: number;
      routes_missing_endpoint_assets?: number;
      odp_invalid_splitter_ratios?: number;
      odp_splitter_total_port_mismatches?: number;
      device_actual_port_count_mismatches?: number;
      cable_fiber_core_count_mismatches?: number;
      fiber_cores_missing_tube_color?: number;
      fiber_cores_missing_core_color?: number;
      fiber_core_color_mismatches?: number;
      fiber_cores_loss_warnings?: number;
      damaged_active_fiber_cores?: number;
      active_connection_missing_fiber_cores?: number;
      active_connection_fiber_core_status_mismatches?: number;
      used_fiber_cores_without_active_connection?: number;
      fiber_cores_out_of_cable_capacity?: number;
      pending_legacy_device_links: number;
    };
    issues?: Array<{
      type?: string;
      severity?: string;
      entity_type?: string;
      entity_id?: string;
      title?: string;
      message?: string;
      action_hint?: string;
    }>;
  };
};

const REGION_PAGE_SIZE = 8;

export default function DataManagementPage() {
  const { token, me } = useSession();
  const { t } = useTranslate();
  const normalizedRole = useMemo(() => normalizeRole(me.role), [me.role]);
  const isSuperadmin = normalizedRole === "superadmin";
  const isAdminRegion = normalizedRole === "adminregion";
  const isValidator = normalizedRole === "validator";
  const canViewQuality = !isValidator;

  const [regions, setRegions] = useState<RegionsListResponse["data"]>([]);
  const [assetCategories, setAssetCategories] = useState<DataCategory[]>(ASSET_DATA_CATEGORIES);
  const focusedAssetCategories = useMemo(
    () => (isValidator ? assetCategories.filter((category) => category.slug === "odp") : assetCategories),
    [assetCategories, isValidator],
  );
  const [globalSummary, setGlobalSummary] = useState<Record<string, CategorySummary>>({});
  const [regionSummaryCache, setRegionSummaryCache] = useState<Record<string, RegionCoreSummary>>({});
  const [regionSummaryLoadingIds, setRegionSummaryLoadingIds] = useState<Set<string>>(new Set());
  const [regionDetailsCache, setRegionDetailsCache] = useState<Record<string, RegionCategorySummary>>({});
  const [regionDetailsLoadingIds, setRegionDetailsLoadingIds] = useState<Set<string>>(new Set());
  const [searchRegion, setSearchRegion] = useState("");
  const [regionPage, setRegionPage] = useState(1);
  const [activeTab, setActiveTab] = useState("overview");
  const [qualityRegionId, setQualityRegionId] = useState("all");
  const [focusedRegionId, setFocusedRegionId] = useState("");
  const [qualityCache, setQualityCache] = useState<Record<string, DataQualityReport>>({});
  const [qualityLoading, setQualityLoading] = useState(false);
  const [qualityError, setQualityError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string } | null>(null);

  const scopeRegionIds = useMemo(
    () => new Set((me.app_user.user_region_scopes || []).map((scope) => scope.region_id)),
    [me.app_user.user_region_scopes],
  );

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError(null);
      try {
        const [regionsRes, deviceTypesRes] = await Promise.all([
          apiFetch<RegionsListResponse>("/regions?page=1&limit=200", { token }),
          apiFetch<PaginatedResponse<DeviceTypeCatalog>>("/deviceTypes?page=1&limit=200&is_active=true", { token }),
        ]);

        let nextRegions = regionsRes.data || [];
        if (!isSuperadmin) {
          nextRegions = nextRegions.filter((region) => scopeRegionIds.has(region.id));
        }

        const staticAssetCategories = ASSET_DATA_CATEGORIES.filter((item) => !item.deviceTypeKey);
        const dynamicDeviceCategories = (deviceTypesRes.data || [])
          .filter((item) => item.device_type_key)
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .map((item) => ({
            slug: deviceTypeKeyToSlug(item.device_type_key),
            label: item.device_type_name || item.device_type_key,
            description: item.description || "Network device asset",
            resource: "devices" as const,
            deviceTypeKey: item.device_type_key,
            group: "asset" as const,
          }));

        const nextAssetCategories = [...staticAssetCategories, ...dynamicDeviceCategories];

        const nextGlobalSummary = await fetchGlobalSummaryForScope(
          token,
          nextAssetCategories,
          nextRegions,
          isSuperadmin,
        );

        if (cancelled) return;

        setRegions(nextRegions);
        setAssetCategories(nextAssetCategories);
        setRegionSummaryCache({});
        setRegionDetailsCache({});
        setGlobalSummary(nextGlobalSummary);
      } catch (err) {
        if (cancelled) return;
        setError({ message: (err as Error).message });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [token, isSuperadmin, scopeRegionIds]);

  const subtitle = useMemo(() => {
    if (isSuperadmin) return t("assetOverview.subtitle.superadmin");
    if (isAdminRegion) return t("assetOverview.subtitle.adminRegion", { count: scopeRegionIds.size });
    return t("assetOverview.subtitle.validator", { count: scopeRegionIds.size });
  }, [t, isSuperadmin, isAdminRegion, scopeRegionIds.size]);

  const filteredRegions = useMemo(() => {
    const keyword = searchRegion.trim().toLowerCase();
    if (!keyword) return regions;
    return regions.filter((region) => {
      const regionName = (region.region_name || "").toLowerCase();
      const regionCode = (region.region_id || "").toLowerCase();
      return regionName.includes(keyword) || regionCode.includes(keyword);
    });
  }, [regions, searchRegion]);

  const totalRegionPages = Math.max(1, Math.ceil(filteredRegions.length / REGION_PAGE_SIZE));
  const safeRegionPage = Math.min(regionPage, totalRegionPages);
  const pagedRegions = useMemo(() => {
    const start = (safeRegionPage - 1) * REGION_PAGE_SIZE;
    return filteredRegions.slice(start, start + REGION_PAGE_SIZE);
  }, [filteredRegions, safeRegionPage]);

  useEffect(() => {
    setRegionPage(1);
  }, [searchRegion]);

  useEffect(() => {
    if (!canViewQuality && activeTab === "quality") {
      setActiveTab("overview");
    }
  }, [canViewQuality, activeTab]);

  useEffect(() => {
    if (!regions.length) {
      setFocusedRegionId("");
      return;
    }
    setFocusedRegionId((prev) => (prev && regions.some((region) => region.id === prev) ? prev : regions[0].id));
  }, [regions]);

  useEffect(() => {
    if (!pagedRegions.length || !assetCategories.length) return;
    let cancelled = false;

    async function run() {
      const missingRegions = pagedRegions.filter((region) => !regionSummaryCache[region.id]);
      if (!missingRegions.length) return;

      const missingIds = new Set(missingRegions.map((region) => region.id));
      setRegionSummaryLoadingIds((prev) => new Set([...prev, ...missingIds]));

      try {
        const popPath = categoryPath(assetCategories, "pop");
        const routePath = categoryPath(assetCategories, "route");
        const projectPath = categoryPath(assetCategories, "projects");

        const entries = await Promise.all(
          missingRegions.map(async (region) => {
            const [popSummary, routeSummary, projectSummary, deviceSummary, customerSummary] = await Promise.all([
              fetchSummaryByPath(`${popPath}&region_id=${encodeURIComponent(region.id)}`, token),
              fetchSummaryByPath(`${routePath}&region_id=${encodeURIComponent(region.id)}`, token),
              fetchSummaryByPath(`${projectPath}&region_id=${encodeURIComponent(region.id)}`, token),
              fetchSummaryByPath(`/devices?page=1&limit=1&region_id=${encodeURIComponent(region.id)}`, token),
              fetchSummaryByPath(`/customers?page=1&limit=1&region_id=${encodeURIComponent(region.id)}`, token),
            ]);
            const routeMetrics = await fetchRouteMetrics(token, region.id);
            return [
              region.id,
              {
                pops: popSummary.total,
                routes: routeSummary.total,
                routeDistanceMeters: routeMetrics.routeDistanceMeters,
                cableDevices: routeMetrics.linkedCableCount,
                projects: projectSummary.total,
                devices: deviceSummary.total,
                customers: customerSummary.total,
                popLatestUpdatedAt: popSummary.latestUpdatedAt,
                deviceLatestUpdatedAt: deviceSummary.latestUpdatedAt,
                routeLatestUpdatedAt: routeMetrics.latestUpdatedAt || routeSummary.latestUpdatedAt,
              } satisfies RegionCoreSummary,
            ] as const;
          }),
        );

        if (cancelled) return;

        setRegionSummaryCache((prev) => {
          const next = { ...prev };
          entries.forEach(([regionId, summary]) => {
            next[regionId] = summary;
          });
          return next;
        });
      } catch {
        // Keep silent, card-level loading will fallback to 0 on next render.
      } finally {
        if (!cancelled) {
          setRegionSummaryLoadingIds((prev) => {
            const next = new Set(prev);
            missingIds.forEach((id) => next.delete(id));
            return next;
          });
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [pagedRegions, token, assetCategories, regionSummaryCache]);

  const activeDeviceTypesCount = useMemo(
    () => assetCategories.filter((category) => category.resource === "devices" && category.deviceTypeKey).length,
    [assetCategories],
  );

  const coreStats = useMemo<CoreStat[]>(
    () => [
      {
        key: "regions",
        label: "assetOverview.stat.regions",
        value: regions.length,
      },
      {
        key: "pop",
        label: "assetOverview.stat.pop",
        value: globalSummary.pop?.total ?? 0,
        latestUpdatedAt: globalSummary.pop?.latestUpdatedAt,
      },
      {
        key: "devices",
        label: "assetOverview.stat.devices",
        value: globalSummary.devices?.total ?? 0,
        latestUpdatedAt: globalSummary.devices?.latestUpdatedAt,
      },
      {
        key: "route-length",
        label: "assetOverview.stat.routeLength",
        value: metersToKilometers(globalSummary.routeMetrics?.total ?? 0),
        unit: "km",
        caption: t("assetOverview.caption.routes", { count: globalSummary.route?.total ?? 0 }),
        latestUpdatedAt: globalSummary.routeMetrics?.latestUpdatedAt || globalSummary.route?.latestUpdatedAt,
      },
      {
        key: "cable-devices",
        label: "assetOverview.stat.cableDevices",
        value: globalSummary.cable?.total ?? 0,
        caption: t("assetOverview.caption.inventory"),
        latestUpdatedAt: globalSummary.cable?.latestUpdatedAt,
      },
      {
        key: "projects",
        label: "assetOverview.stat.projects",
        value: globalSummary.projects?.total ?? 0,
        latestUpdatedAt: globalSummary.projects?.latestUpdatedAt,
      },
      {
        key: "device-types",
        label: "assetOverview.stat.deviceTypes",
        value: activeDeviceTypesCount,
        caption: t("assetOverview.caption.masterCatalog"),
      },
    ],
    [regions.length, globalSummary, activeDeviceTypesCount, t],
  );
  const visibleCoreStats = useMemo(
    () => (isSuperadmin ? coreStats : coreStats.filter((item) => item.key !== "regions")),
    [coreStats, isSuperadmin],
  );
  const summaryStats = useMemo(
    () =>
      visibleCoreStats.map((stat) => ({
        key: stat.key,
        label: t(stat.label),
        value: formatStatValue(stat.value, stat.unit),
        caption: stat.caption || t("assetOverview.caption.update", { value: formatDateTime(stat.latestUpdatedAt) }),
        icon: getStatIcon(stat.key),
        tone: getStatTone(stat.key),
      })),
    [visibleCoreStats, t],
  );

  const focusedRegion = useMemo(
    () => regions.find((region) => region.id === focusedRegionId) || null,
    [regions, focusedRegionId],
  );
  const focusedRegionSummary = focusedRegion ? regionSummaryCache[focusedRegion.id] : null;
    const focusedRegionDetail = focusedRegion ? regionDetailsCache[focusedRegion.id] : null;
  const focusedRegionDetailLoading = focusedRegion ? regionDetailsLoadingIds.has(focusedRegion.id) && !focusedRegionDetail : false;
  const focusedRegionLastUpdated = focusedRegionSummary
    ? latestDate(
        focusedRegionSummary.popLatestUpdatedAt,
        focusedRegionSummary.deviceLatestUpdatedAt,
        focusedRegionSummary.routeLatestUpdatedAt,
      )
    : null;

  const qualityKey = useMemo(() => qualityRegionId || "all", [qualityRegionId]);

  const regionOptions = useMemo(
    () => [
      { value: "all", label: t("dataQuality.allRegions") },
      ...regions.map((region) => ({
        value: region.id,
        label: `${region.region_name} (${region.region_id})`,
      })),
    ],
    [regions, t],
  );

  useEffect(() => {
    if (activeTab !== "quality") return;
    if (qualityCache[qualityKey]) return;
    let cancelled = false;

    async function run() {
      setQualityLoading(true);
      setQualityError("");
      try {
        const suffix = qualityRegionId === "all" ? "" : `&region_id=${encodeURIComponent(qualityRegionId)}`;
        const [pops, devices, devicePorts, topologyIntegrity] = await Promise.all([
          fetchAllPaginated<GenericItem>(`/pops?page=1&limit=100${suffix}`, token, 100),
          fetchAllPaginated<DeviceQualityItem>(`/devices?page=1&limit=100${suffix}`, token, 100),
          fetchAllPaginated<DevicePortQualityItem>(`/devicePorts?page=1&limit=100${suffix}`, token, 100),
          apiFetch<TopologyIntegrityResponse>(`/topology/integrity${qualityRegionId === "all" ? "" : `?region_id=${encodeURIComponent(qualityRegionId)}`}`, { token }),
        ]);

        if (cancelled) return;
        setQualityCache((prev) => ({
          ...prev,
          [qualityKey]: buildDataQualityReport(pops, devices, devicePorts, topologyIntegrity.data, qualityRegionId),
        }));
      } catch (err) {
        if (cancelled) return;
        setQualityError((err as Error).message);
      } finally {
        if (!cancelled) setQualityLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [activeTab, qualityKey, qualityCache, qualityRegionId, token]);

  useEffect(() => {
    if (!focusedRegion || !assetCategories.length) return;
    const regionId = focusedRegion.id;
    const needSummary = !regionSummaryCache[regionId];
    const needDetail = !regionDetailsCache[regionId];
    if (!needSummary && !needDetail) return;
    let cancelled = false;

    async function run() {
      if (needSummary) {
        setRegionSummaryLoadingIds((prev) => new Set([...prev, regionId]));
      }
      if (needDetail) {
        setRegionDetailsLoadingIds((prev) => new Set([...prev, regionId]));
      }
      try {
        const popPath = categoryPath(assetCategories, "pop");
        const routePath = categoryPath(assetCategories, "route");
        const projectPath = categoryPath(assetCategories, "projects");

        const [popSummary, routeSummary, projectSummary, deviceSummary, customerSummary, routeMetrics, categorySummaries] = await Promise.all([
          fetchSummaryByPath(`${popPath}&region_id=${encodeURIComponent(regionId)}`, token),
          fetchSummaryByPath(`${routePath}&region_id=${encodeURIComponent(regionId)}`, token),
          fetchSummaryByPath(`${projectPath}&region_id=${encodeURIComponent(regionId)}`, token),
          fetchSummaryByPath(`/devices?page=1&limit=1&region_id=${encodeURIComponent(regionId)}`, token),
          fetchSummaryByPath(`/customers?page=1&limit=1&region_id=${encodeURIComponent(regionId)}`, token),
          fetchRouteMetrics(token, regionId),
          needDetail
            ? Promise.all(
                assetCategories.map((category) =>
                  fetchSummaryByPath(
                    `${buildCategoryApiPath(category, { page: 1, limit: 1 })}&region_id=${encodeURIComponent(regionId)}`,
                    token,
                  ),
                ),
              )
            : Promise.resolve([]),
        ]);

        if (cancelled) return;

        if (needSummary) {
          setRegionSummaryCache((prev) => ({
            ...prev,
            [regionId]: {
              pops: popSummary.total,
              routes: routeSummary.total,
              routeDistanceMeters: routeMetrics.routeDistanceMeters,
              cableDevices: routeMetrics.linkedCableCount,
              projects: projectSummary.total,
              devices: deviceSummary.total,
              customers: customerSummary.total,
              popLatestUpdatedAt: popSummary.latestUpdatedAt,
              deviceLatestUpdatedAt: deviceSummary.latestUpdatedAt,
              routeLatestUpdatedAt: routeMetrics.latestUpdatedAt || routeSummary.latestUpdatedAt,
            },
          }));
        }

        if (needDetail) {
          const summaryMap: RegionCategorySummary = {};
          assetCategories.forEach((category, index) => {
            summaryMap[category.slug] = categorySummaries[index];
          });
          setRegionDetailsCache((prev) => ({
            ...prev,
            [regionId]: summaryMap,
          }));
        }
      } finally {
        if (!cancelled) {
          if (needSummary) {
            setRegionSummaryLoadingIds((prev) => {
              const next = new Set(prev);
              next.delete(regionId);
              return next;
            });
          }
          if (needDetail) {
            setRegionDetailsLoadingIds((prev) => {
              const next = new Set(prev);
              next.delete(regionId);
              return next;
            });
          }
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [focusedRegion, assetCategories, token, regionSummaryCache, regionDetailsCache]);

  const activeQualityReport = qualityCache[qualityKey];
  const activeQualityKpis = activeQualityReport?.kpis || [];
  const activeOdpIssues = activeQualityReport?.odpIssues || [];
  const activeQualityIssueGroups = activeQualityReport?.issueGroups || [];
  const activeQualityHealth = activeQualityReport?.health || null;
  const activeIntegrityIssues = activeQualityReport?.integrityIssues || [];

  async function handleRefreshQuality() {
    const nextCache = { ...qualityCache };
    delete nextCache[qualityKey];
    setQualityCache(nextCache);
    setQualityError("");
    setQualityLoading(true);
    try {
      const suffix = qualityRegionId === "all" ? "" : `&region_id=${encodeURIComponent(qualityRegionId)}`;
      const [pops, devices, devicePorts, topologyIntegrity] = await Promise.all([
        fetchAllPaginated<GenericItem>(`/pops?page=1&limit=100${suffix}`, token, 100),
        fetchAllPaginated<DeviceQualityItem>(`/devices?page=1&limit=100${suffix}`, token, 100),
        fetchAllPaginated<DevicePortQualityItem>(`/devicePorts?page=1&limit=100${suffix}`, token, 100),
        apiFetch<TopologyIntegrityResponse>(`/topology/integrity${qualityRegionId === "all" ? "" : `?region_id=${encodeURIComponent(qualityRegionId)}`}`, { token }),
      ]);
      setQualityCache((prev) => ({ ...prev, [qualityKey]: buildDataQualityReport(pops, devices, devicePorts, topologyIntegrity.data, qualityRegionId) }));
    } catch (err) {
      setQualityError((err as Error).message || "Gagal memuat Data Quality KPI.");
    } finally {
      setQualityLoading(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      {/* Double-Bezel Hero Header */}
      <div className="rounded-[1.5rem] border border-border/40 bg-muted/10 p-1 shadow-2xs dark:bg-white/[0.01]">
        <div className="rounded-[calc(1.5rem-0.25rem)] border border-border/60 bg-card p-4 shadow-xs md:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("assetOverview.eyebrow")}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-border/60 bg-background/50 text-xs font-medium">{subtitle}</Badge>
                {!isSuperadmin ? <Badge variant="secondary" className="text-xs font-medium tabular-nums">{t("assetOverview.regionScope", { count: regions.length })}</Badge> : null}
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{t("assetOverview.title")}</h2>
                <p className="max-w-2xl text-sm text-muted-foreground leading-normal">
                  {t("assetOverview.description")}
                </p>
              </div>
            </div>
            <AddDataMenu
              canCreatePop={isSuperadmin || isAdminRegion}
              canCreateDevice={isSuperadmin || isAdminRegion}
              canManageMaster={isSuperadmin}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:inline-grid sm:w-fit rounded-full border border-border/50 bg-muted/20 p-1">
            <div className="h-7 w-28 rounded-full bg-muted/40 animate-pulse" />
            <div className="h-7 w-24 rounded-full bg-muted/20 animate-pulse" />
          </div>
          {!isValidator ? <AssetSummaryLoading /> : null}
          {isSuperadmin ? (
            <RegionCardGridSkeleton count={8} />
          ) : (
            <FocusedRegionSkeleton />
          )}
        </div>
      ) : null}
      {!loading && error ? <AppLoading label={error.message || t("assetOverview.loadFailed")} variant="error" /> : null}

      {!loading && !error ? (
        <div className="space-y-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
            <TabsList className={`grid ${canViewQuality ? "grid-cols-2" : "grid-cols-1"} sm:inline-grid sm:w-fit rounded-full border border-border/50 bg-muted/20 p-1`}>
              <TabsTrigger value="overview" className="rounded-full px-4 py-1.5 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">{t(isValidator ? "assetOverview.tab.validatorHome" : "assetOverview.tab.overview")}</TabsTrigger>
              {canViewQuality ? <TabsTrigger value="quality" className="rounded-full px-4 py-1.5 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">{t("assetOverview.tab.quality")}</TabsTrigger> : null}
            </TabsList>

              <TabsContent value="overview" className="space-y-3">
                {!isValidator ? <AssetSummaryStrip title={t(isSuperadmin ? "assetOverview.summary.global" : "assetOverview.summary.regionScope")} stats={summaryStats} /> : null}

                {isSuperadmin ? (
                  <RegionCardGrid
                    regions={pagedRegions}
                    allRegionsCount={regions.length}
                    assetCategories={assetCategories}
                    token={token}
                    regionSummaryCache={regionSummaryCache}
                    regionSummaryLoadingIds={regionSummaryLoadingIds}
                    searchRegion={searchRegion}
                    safeRegionPage={safeRegionPage}
                    totalRegionPages={totalRegionPages}
                    onSearchRegionChange={setSearchRegion}
                    onPrevPage={() => setRegionPage((prev) => Math.max(1, prev - 1))}
                    onNextPage={() => setRegionPage((prev) => Math.min(totalRegionPages, prev + 1))}
                    formatDateTime={formatDateTime}
                    formatKilometers={formatKilometers}
                    latestDate={latestDate}
                  />
                ) : null}

                {!isSuperadmin ? (
                  <FocusedRegionCard
                    title={t(isAdminRegion ? "assetOverview.focused.inventoryRegion" : "assetOverview.focused.validatorWorkspace")}
                    focusedRegion={focusedRegion}
                    regions={regions}
                    focusedRegionId={focusedRegionId}
                    focusedRegionDetail={focusedRegionDetail}
                    focusedRegionDetailLoading={focusedRegionDetailLoading}
                    focusedRegionLastUpdated={focusedRegionLastUpdated}
                    focusedAssetCategories={focusedAssetCategories}
                    isAdminRegion={isAdminRegion}
                    onFocusedRegionChange={setFocusedRegionId}
                    formatDateTime={formatDateTime}
                  />
                ) : null}
              </TabsContent>

            {canViewQuality ? (
              <TabsContent value="quality" className="space-y-3">
                <DataQualityPanel
                  regionOptions={regionOptions}
                  qualityRegionId={qualityRegionId}
                  qualityLoading={qualityLoading}
                  qualityError={qualityError || t("assetOverview.qualityLoadFailed")}
                  kpis={activeQualityKpis}
                  issues={activeOdpIssues}
                  issueGroups={activeQualityIssueGroups}
                  health={activeQualityHealth}
                  integrityIssues={activeIntegrityIssues}
                  onRegionChange={setQualityRegionId}
                  onRefresh={() => void handleRefreshQuality()}
                />
              </TabsContent>
            ) : null}
          </Tabs>
        </div>
      ) : null}
    </div>
  );
}

function categoryPath(categories: DataCategory[], slug: string) {
  const category = categories.find((item) => item.slug === slug);
  if (!category) return "/devices?page=1&limit=1";
  return buildCategoryApiPath(category, { page: 1, limit: 1 });
}

async function fetchSummaryByPath(path: string, token: string): Promise<CategorySummary> {
  const payload = await apiFetch<PaginatedResponse<GenericItem>>(path, { token });
  const first = payload.data?.[0];
  return {
    total: payload.meta?.total ?? payload.data?.length ?? 0,
    latestUpdatedAt: first?.updated_at || first?.created_at || null,
  };
}

function mergeCategorySummaries(summaries: CategorySummary[]): CategorySummary {
  return {
    total: summaries.reduce((acc, item) => acc + item.total, 0),
    latestUpdatedAt: latestDate(...summaries.map((item) => item.latestUpdatedAt)),
  };
}

async function fetchGlobalSummaryForScope(
  token: string,
  categories: DataCategory[],
  regions: RegionsListResponse["data"],
  isSuperadmin: boolean,
): Promise<Record<string, CategorySummary>> {
  const popPath = categoryPath(categories, "pop");
  const routePath = categoryPath(categories, "route");
  const cablePath = categoryPath(categories, "cable");
  const projectPath = categoryPath(categories, "projects");

  if (isSuperadmin) {
    const [devices, pop, route, cable, projects, routeMetrics] = await Promise.all([
      fetchSummaryByPath("/devices?page=1&limit=1", token),
      fetchSummaryByPath(popPath, token),
      fetchSummaryByPath(routePath, token),
      fetchSummaryByPath(cablePath, token),
      fetchSummaryByPath(projectPath, token),
      fetchRouteMetrics(token),
    ]);

    return {
      devices,
      pop,
      route,
      cable,
      projects,
      routeMetrics: {
        total: routeMetrics.routeDistanceMeters,
        latestUpdatedAt: routeMetrics.latestUpdatedAt,
      },
    };
  }

  const entries = await Promise.all(
    regions.map(async (region) => {
      const regionId = encodeURIComponent(region.id);
      const [devices, pop, route, cable, projects, routeMetrics] = await Promise.all([
        fetchSummaryByPath(`/devices?page=1&limit=1&region_id=${regionId}`, token),
        fetchSummaryByPath(`${popPath}&region_id=${regionId}`, token),
        fetchSummaryByPath(`${routePath}&region_id=${regionId}`, token),
        fetchSummaryByPath(`${cablePath}&region_id=${regionId}`, token),
        fetchSummaryByPath(`${projectPath}&region_id=${regionId}`, token),
        fetchRouteMetrics(token, region.id),
      ]);

      return {
        devices,
        pop,
        route,
        cable,
        projects,
        routeMetrics: {
          total: routeMetrics.routeDistanceMeters,
          latestUpdatedAt: routeMetrics.latestUpdatedAt,
        },
      };
    }),
  );

  return {
    devices: mergeCategorySummaries(entries.map((item) => item.devices)),
    pop: mergeCategorySummaries(entries.map((item) => item.pop)),
    route: mergeCategorySummaries(entries.map((item) => item.route)),
    cable: mergeCategorySummaries(entries.map((item) => item.cable)),
    projects: mergeCategorySummaries(entries.map((item) => item.projects)),
    routeMetrics: mergeCategorySummaries(entries.map((item) => item.routeMetrics)),
  };
}

function latestDate(...values: Array<string | null | undefined>) {
  const valid = values
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value))
    .filter((date) => !Number.isNaN(date.getTime()));
  if (!valid.length) return null;
  const latest = new Date(Math.max(...valid.map((date) => date.getTime())));
  return latest.toISOString();
}

async function fetchAllPaginated<T>(pathWithPage: string, token: string, limit = 100) {
  const rows: T[] = [];
  let page = 1;

  while (true) {
    const path = pathWithPage.replace(/page=\d+/i, `page=${page}`).replace(/limit=\d+/i, `limit=${limit}`);
    const payload = await apiFetch<PaginatedResponse<T>>(path, { token });
    const pageRows = payload.data || [];
    rows.push(...pageRows);

    const total = payload.meta?.total ?? 0;
    if (!pageRows.length) break;
    if (total && rows.length >= total) break;
    if (!total && pageRows.length < limit) break;
    page += 1;
  }

  return rows;
}

async function fetchRouteMetrics(token: string, regionId?: string) {
  const suffix = regionId ? `&region_id=${encodeURIComponent(regionId)}` : "";
  const [routes, links] = await Promise.all([
    fetchAllPaginated<RouteItem>(`/routes?page=1&limit=100${suffix}`, token, 100),
    fetchAllPaginated<DeviceLinkItem>(`/deviceLinks?page=1&limit=100${suffix}`, token, 100),
  ]);

  const routeDistanceMeters = routes.reduce((acc, route) => acc + normalizeNumber(route.distance_meters), 0);
  const latestUpdatedAt = latestDate(
    ...routes.map((route) => route.updated_at || route.created_at || null),
    ...links.map((link) => link.updated_at || link.created_at || null),
  );

  const linkedCableSet = new Set(
    links
      .filter((link) => link.route_id && link.cable_device_id)
      .map((link) => String(link.cable_device_id)),
  );

  return {
    routeDistanceMeters,
    linkedCableCount: linkedCableSet.size,
    latestUpdatedAt,
  };
}

function normalizeNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function metersToKilometers(value: number) {
  return Math.round((value / 1000) * 10) / 10;
}

function formatKilometers(valueMeters: number) {
  return `${metersToKilometers(valueMeters).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}

function formatStatValue(value: number, unit?: string) {
  if (unit === "km") {
    return value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  }
  return value.toLocaleString("id-ID");
}

function getStatIcon(key: string) {
  const icons = {
    regions: Globe2,
    pop: MapPin,
    devices: Database,
    "route-length": Network,
    "cable-devices": Cable,
    projects: FolderKanban,
    "device-types": Building2,
  };
  return icons[key as keyof typeof icons] || Database;
}

function getStatTone(key: string): "blue" | "emerald" | "amber" | "rose" | "slate" {
  if (key === "devices" || key === "device-types") return "blue";
  if (key === "pop" || key === "regions") return "emerald";
  if (key === "route-length" || key === "cable-devices") return "amber";
  if (key === "projects") return "slate";
  return "blue";
}

function buildDataQualityReport(
  pops: GenericItem[],
  devices: DeviceQualityItem[],
  devicePorts: DevicePortQualityItem[],
  topologyIntegrity?: TopologyIntegrityResponse["data"],
  regionId = "all",
): DataQualityReport {
  const topologyMetrics = topologyIntegrity?.metrics;
  const popMissingGeo = pops.filter((item) => !hasAnyValue(item, ["latitude", "longitude"])).length;
  const deviceMissingPop = devices.filter((item) => !hasAnyValue(item, ["pop_id", "pop_uuid", "pop_ref_id"])).length;
  const deviceMissingImage = devices.filter((item) => !hasImageAttachment(item)).length;
  const deviceMissingGeo = devices.filter((item) => !hasAnyValue(item, ["latitude", "longitude"])).length;
  const deviceMissingSerial = devices.filter((item) => !hasAnyValue(item, ["serial_number"])).length;
  const pendingValidation = [...pops, ...devices].filter((item) => !isValidated(item)).length;
  const odpDevices = devices.filter((item) => String(item.device_type_key || "").toUpperCase() === "ODP");
  const odpIds = new Set(odpDevices.map((item) => item.id));
  const odpPorts = devicePorts.filter((port) => port.device_id && odpIds.has(port.device_id));
  const portDeviceIds = new Set(odpPorts.map((port) => port.device_id).filter(Boolean));
  const odpWithoutPorts = odpDevices.filter((item) => !portDeviceIds.has(item.id)).length;
  const odpPendingValidation = odpDevices.filter((item) => !isValidated(item)).length;
  const usedWithoutEndpoint = odpPorts.filter(
    (port) => port.status === "used" && !hasAnyValue(port, ["customer_id", "ont_device_id"]),
  ).length;
  const assignedNotUsed = odpPorts.filter(
    (port) => hasAnyValue(port, ["customer_id", "ont_device_id"]) && port.status !== "used",
  ).length;
  const downOrMaintenancePorts = odpPorts.filter((port) => port.status === "down" || port.status === "maintenance").length;
  const issueBaseHref = `/data-management/list/odp${regionId === "all" ? "" : `?region_id=${encodeURIComponent(regionId)}`}`;
  const withIssueHref = (issueKey: string) => {
    if (issueKey === "odp-pending-validation") {
      return `${issueBaseHref}${issueBaseHref.includes("?") ? "&" : "?"}validation_status=unvalidated`;
    }
    return issueBaseHref;
  };
  const topologyHref = `/data-management${regionId === "all" ? "" : `?region_id=${encodeURIComponent(regionId)}`}`;
  const metric = (key: keyof NonNullable<TopologyIntegrityResponse["data"]["metrics"]>) => topologyMetrics?.[key] ?? 0;

  const kpis: DataQualityKpi[] = [
    { key: "pop-missing-geo", label: "dq.kpi.popMissingGeo.label", value: popMissingGeo, note: "dq.kpi.popMissingGeo.note" },
    { key: "device-missing-pop", label: "dq.kpi.deviceMissingPop.label", value: deviceMissingPop, note: "dq.kpi.deviceMissingPop.note" },
    { key: "device-missing-image", label: "dq.kpi.deviceMissingImage.label", value: deviceMissingImage, note: "dq.kpi.deviceMissingImage.note" },
    { key: "device-missing-geo", label: "dq.kpi.deviceMissingGeo.label", value: deviceMissingGeo, note: "dq.kpi.deviceMissingGeo.note" },
    { key: "device-missing-serial", label: "dq.kpi.deviceMissingSerial.label", value: deviceMissingSerial, note: "dq.kpi.deviceMissingSerial.note" },
    { key: "pending-validation", label: "dq.kpi.pendingValidation.label", value: pendingValidation, note: "dq.kpi.pendingValidation.note" },
    { key: "odp-total", label: "dq.kpi.odpTotal.label", value: odpDevices.length, note: "dq.kpi.odpTotal.note" },
    { key: "odp-pending-validation", label: "dq.kpi.odpPendingValidation.label", value: odpPendingValidation, note: "dq.kpi.odpPendingValidation.note" },
    { key: "odp-port-mismatch", label: "dq.kpi.odpPortMismatch.label", value: usedWithoutEndpoint + assignedNotUsed, note: "dq.kpi.odpPortMismatch.note" },
    {
      key: "topology-core-overlap",
      label: "dq.kpi.topologyCoreOverlap.label",
      value: topologyMetrics?.overlap_core_conflicts ?? 0,
      note: "dq.kpi.topologyCoreOverlap.note",
    },
    {
      key: "fiber-core-occupancy-drift",
      label: "dq.kpi.fiberCoreOccupancyDrift.label",
      value:
        metric("active_connection_missing_fiber_cores")
        + metric("active_connection_fiber_core_status_mismatches")
        + metric("used_fiber_cores_without_active_connection"),
      note: "dq.kpi.fiberCoreOccupancyDrift.note",
    },
    {
      key: "fiber-core-color-health",
      label: "dq.kpi.fiberCoreColorHealth.label",
      value:
        metric("fiber_cores_missing_tube_color")
        + metric("fiber_cores_missing_core_color")
        + metric("fiber_core_color_mismatches"),
      note: "dq.kpi.fiberCoreColorHealth.note",
    },
    {
      key: "topology-orphan-connections",
      label: "dq.kpi.topologyOrphanConnections.label",
      value: topologyMetrics?.orphan_port_connections ?? 0,
      note: "dq.kpi.topologyOrphanConnections.note",
    },
    {
      key: "legacy-links-pending",
      label: "dq.kpi.legacyLinksPending.label",
      value: topologyMetrics?.pending_legacy_device_links ?? 0,
      note: "dq.kpi.legacyLinksPending.note",
    },
  ];

  const odpIssues: DataQualityIssue[] = [
    {
      key: "odp-without-ports",
      label: "dq.issue.odpWithoutPorts.label",
      value: odpWithoutPorts,
      severity: odpWithoutPorts ? "high" : "low",
      note: "dq.issue.odpWithoutPorts.note",
      href: withIssueHref("odp-without-ports"),
    },
    {
      key: "odp-pending-validation",
      label: "dq.issue.odpPendingValidation.label",
      value: odpPendingValidation,
      severity: odpPendingValidation ? "medium" : "low",
      note: "dq.issue.odpPendingValidation.note",
      href: withIssueHref("odp-pending-validation"),
    },
    {
      key: "odp-used-without-endpoint",
      label: "dq.issue.odpUsedWithoutEndpoint.label",
      value: usedWithoutEndpoint,
      severity: usedWithoutEndpoint ? "high" : "low",
      note: "dq.issue.odpUsedWithoutEndpoint.note",
      href: withIssueHref("odp-used-without-endpoint"),
    },
    {
      key: "odp-assigned-not-used",
      label: "dq.issue.odpAssignedNotUsed.label",
      value: assignedNotUsed,
      severity: assignedNotUsed ? "high" : "low",
      note: "dq.issue.odpAssignedNotUsed.note",
      href: withIssueHref("odp-assigned-not-used"),
    },
    {
      key: "odp-down-maintenance",
      label: "dq.issue.odpDownMaintenance.label",
      value: downOrMaintenancePorts,
      severity: downOrMaintenancePorts ? "medium" : "low",
      note: "dq.issue.odpDownMaintenance.note",
      href: withIssueHref("odp-down-maintenance"),
    },
  ];

  const topologyIssues: DataQualityIssue[] = [
    {
      key: "overlap-core-conflicts",
      label: "dq.issue.overlapCoreConflicts.label",
      value: metric("overlap_core_conflicts"),
      severity: metric("overlap_core_conflicts") ? "high" : "low",
      note: "dq.issue.overlapCoreConflicts.note",
      href: topologyHref,
    },
    {
      key: "orphan-port-connections",
      label: "dq.issue.orphanPortConnections.label",
      value: metric("orphan_port_connections"),
      severity: metric("orphan_port_connections") ? "high" : "low",
      note: "dq.issue.orphanPortConnections.note",
      href: topologyHref,
    },
    {
      key: "cross-region-connections",
      label: "dq.issue.crossRegionConnections.label",
      value: metric("cross_region_connections"),
      severity: metric("cross_region_connections") ? "high" : "low",
      note: "dq.issue.crossRegionConnections.note",
      href: topologyHref,
    },
    {
      key: "same-device-connections",
      label: "dq.issue.sameDeviceConnections.label",
      value: metric("same_device_connections"),
      severity: metric("same_device_connections") ? "medium" : "low",
      note: "dq.issue.sameDeviceConnections.note",
      href: topologyHref,
    },
    {
      key: "pending-legacy-links",
      label: "dq.issue.pendingLegacyLinks.label",
      value: metric("pending_legacy_device_links"),
      severity: metric("pending_legacy_device_links") ? "medium" : "low",
      note: "dq.issue.pendingLegacyLinks.note",
      href: topologyHref,
    },
  ];

  const coreIssues: DataQualityIssue[] = [
    {
      key: "active-connection-missing-fiber-cores",
      label: "dq.issue.activeConnectionMissingFiberCores.label",
      value: metric("active_connection_missing_fiber_cores"),
      severity: metric("active_connection_missing_fiber_cores") ? "high" : "low",
      note: "dq.issue.activeConnectionMissingFiberCores.note",
      href: topologyHref,
    },
    {
      key: "active-connection-fiber-core-status-mismatches",
      label: "dq.issue.activeConnectionFiberCoreStatusMismatches.label",
      value: metric("active_connection_fiber_core_status_mismatches"),
      severity: metric("active_connection_fiber_core_status_mismatches") ? "medium" : "low",
      note: "dq.issue.activeConnectionFiberCoreStatusMismatches.note",
      href: topologyHref,
    },
    {
      key: "used-fiber-cores-without-active-connection",
      label: "dq.issue.usedFiberCoresWithoutActiveConnection.label",
      value: metric("used_fiber_cores_without_active_connection"),
      severity: metric("used_fiber_cores_without_active_connection") ? "medium" : "low",
      note: "dq.issue.usedFiberCoresWithoutActiveConnection.note",
      href: topologyHref,
    },
    {
      key: "fiber-core-color-mismatches",
      label: "dq.issue.fiberCoreColorMismatches.label",
      value: metric("fiber_core_color_mismatches"),
      severity: metric("fiber_core_color_mismatches") ? "medium" : "low",
      note: "dq.issue.fiberCoreColorMismatches.note",
      href: topologyHref,
    },
    {
      key: "fiber-cores-loss-warnings",
      label: "dq.issue.fiberCoresLossWarnings.label",
      value: metric("fiber_cores_loss_warnings"),
      severity: metric("fiber_cores_loss_warnings") ? "medium" : "low",
      note: "dq.issue.fiberCoresLossWarnings.note",
      href: topologyHref,
    },
    {
      key: "damaged-active-fiber-cores",
      label: "dq.issue.damagedActiveFiberCores.label",
      value: metric("damaged_active_fiber_cores"),
      severity: metric("damaged_active_fiber_cores") ? "high" : "low",
      note: "dq.issue.damagedActiveFiberCores.note",
      href: topologyHref,
    },
  ];

  const inventoryIssues: DataQualityIssue[] = [
    {
      key: "device-actual-port-count-mismatches",
      label: "dq.issue.deviceActualPortCountMismatches.label",
      value: metric("device_actual_port_count_mismatches"),
      severity: metric("device_actual_port_count_mismatches") ? "medium" : "low",
      note: "dq.issue.deviceActualPortCountMismatches.note",
      href: topologyHref,
    },
    {
      key: "cable-fiber-core-count-mismatches",
      label: "dq.issue.cableFiberCoreCountMismatches.label",
      value: metric("cable_fiber_core_count_mismatches"),
      severity: metric("cable_fiber_core_count_mismatches") ? "medium" : "low",
      note: "dq.issue.cableFiberCoreCountMismatches.note",
      href: topologyHref,
    },
    {
      key: "routes-missing-endpoint-assets",
      label: "dq.issue.routesMissingEndpointAssets.label",
      value: metric("routes_missing_endpoint_assets"),
      severity: metric("routes_missing_endpoint_assets") ? "medium" : "low",
      note: "dq.issue.routesMissingEndpointAssets.note",
      href: topologyHref,
    },
  ];

  const issueGroups: DataQualityIssueGroup[] = [
    {
      key: "topology",
      title: "dq.group.topology.title",
      description: "dq.group.topology.description",
      issues: topologyIssues,
    },
    {
      key: "core",
      title: "dq.group.core.title",
      description: "dq.group.core.description",
      issues: coreIssues,
    },
    {
      key: "odp",
      title: "dq.group.odp.title",
      description: "dq.group.odp.description",
      issues: odpIssues,
    },
    {
      key: "inventory",
      title: "dq.group.inventory.title",
      description: "dq.group.inventory.description",
      issues: inventoryIssues,
    },
  ];
  const allIssues = issueGroups.flatMap((group) => group.issues);
  const totalIssues = allIssues.reduce((sum, issue) => sum + issue.value, 0);
  const criticalIssues = allIssues.filter((issue) => issue.severity === "high").reduce((sum, issue) => sum + issue.value, 0);
  const warningIssues = allIssues.filter((issue) => issue.severity === "medium").reduce((sum, issue) => sum + issue.value, 0);
  const integrityIssues = (topologyIntegrity?.issues || []).slice(0, 50).map((issue, index) => ({
    key: `${issue.type || "issue"}-${issue.entity_id || index}`,
    type: issue.type || "unknown",
    severity: normalizeIntegritySeverity(issue.severity),
    title: issue.title || "Integrity issue",
    message: issue.message || "-",
    actionHint: issue.action_hint || "-",
    entityType: issue.entity_type || "-",
    entityId: issue.entity_id || "-",
  }));

  return {
    kpis,
    odpIssues,
    issueGroups,
    integrityIssues,
    health: {
      totalIssues,
      criticalIssues,
      warningIssues,
      topologyIssues: topologyIssues.reduce((sum, issue) => sum + issue.value, 0),
      coreIssues: coreIssues.reduce((sum, issue) => sum + issue.value, 0),
    },
  };
}

function normalizeIntegritySeverity(value?: string): "critical" | "warning" | "info" {
  const normalized = String(value || "").toLowerCase();
  if (normalized === "critical") return "critical";
  if (normalized === "warning") return "warning";
  return "info";
}

function hasAnyValue(item: Record<string, unknown>, keys: string[]) {
  return keys.some((key) => {
    const value = item[key];
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim() !== "";
    return true;
  });
}

function hasImageAttachment(item: Record<string, unknown>) {
  if (hasAnyValue(item, ["image_attachment_id"])) return true;
  const attachments = item.image_attachments;
  if (Array.isArray(attachments)) return attachments.length > 0;
  if (typeof attachments === "string") {
    try {
      const parsed = JSON.parse(attachments);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  }
  return false;
}

function isValidated(item: Record<string, unknown>) {
  return hasAnyValue(item, ["validation_date", "last_validation_at"]);
}

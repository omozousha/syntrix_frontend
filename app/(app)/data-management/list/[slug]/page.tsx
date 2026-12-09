"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  Boxes,
  Cable,
  CheckSquare,
  ChevronDown,
  CircleDot,
  Download,
  Eye,
  HardDrive,
  Loader2,
  Monitor,
  Network,
  Pencil,
  RadioTower,
  RotateCcw,
  Router as RouterIcon,
  Server,
  Sparkles,
  Split,
  Trash2,
  Users,
  Waypoints,
  X,
  type LucideIcon,
} from "lucide-react";
import { DataBulkActions } from "@/components/features/data-management/device-list/data-bulk-actions";
import { DataEmptyState } from "@/components/features/data-management/device-list/data-empty-state";
import { DataListFilterBar } from "@/components/features/data-management/device-list/data-list-filter-bar";
import { DataListHeader } from "@/components/features/data-management/device-list/data-list-header";
import { OdpCreateModeDialog } from "@/components/features/data-management/device-list/odp-create-mode-dialog";
import { CreateModeDialog, type CreateModeDialogEntityType } from "@/components/features/data-management/device-list/create-mode-dialog";
import { DataListKpiStrip } from "@/components/features/data-management/device-list/data-list-kpi-strip";
import { CUSTOMER_STATUSES, CustomerListSummaryStrip, type CustomerStatusCounts } from "@/components/features/data-management/device-list/customer-list-summary-strip";
import { DataMobileList } from "@/components/features/data-management/device-list/data-mobile-list";
import { DataTableView } from "@/components/features/data-management/device-list/data-table-view";
import { OdpListSummaryStrip } from "@/components/features/data-management/device-list/odp-list-summary-strip";
import { PopListSummaryStrip } from "@/components/features/data-management/device-list/pop-list-summary-strip";
import { OdpPopDistributionPanel } from "@/components/features/data-management/device-list/odp-pop-distribution-panel";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useOdpSummary } from "@/lib/hooks/useOdpSummary";
import { MasterDataQuickEditSheet } from "@/components/features/data-management/master-data-quick-edit-sheet";
import { MasterDataUsageCheckDialog, MasterDataDeleteConfirmDialog } from "@/components/features/data-management/master-data-delete-dialog";
import { MasterDataRenameDialog } from "@/components/features/data-management/master-data-rename-dialog";
import { Badge } from "@/components/ui/badge";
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
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTranslate, type TFn } from "@/lib/use-locale";
import type { MessageKey } from "@/lib/locales";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSession } from "@/components/session-context";
import { apiFetch, type PaginatedResponse } from "@/lib/api";
import { buildCategoryApiPath, getCategoryBySlug } from "@/lib/data-management-config";
import { MASTER_DATA_FORM_CONFIG } from "@/lib/master-data-form-config";
import { MasterDataFormFields, type LookupOptions } from "@/components/features/master-data/master-data-form-renderer";
import { buildDeviceListDisplay, type DeviceListLookupMaps } from "@/lib/display-adapters/device-list-display-adapter";
import {
  buildCustomerQrHref,
  buildDeviceQrHref,
  buildPatchCordLabelPngDataUrl,
  drawPatchCordLabelPdf,
  drawQrLabelPdf,
  formatQrPopLabel,
  loadQrLabelLogoDataUrl,
  loadQrLabelSettings,
  type PatchCordLabelPayload,
} from "@/lib/qr-label";
import { mapValidationStatus } from "@/lib/validation-status";
import {
  type GenericItem,
  pick,
  normalizeHexColor,
  formatDateTime,
  isArchived,
  mapLookupToOptions,
  resolveRelationName,
  sanitizeFileName,
  getApprovalRequestId,
  canWriteResource,
  supportsIsActiveResource,
  supportsSoftDeleteResource,
  supportsPopFilterResource,
  supportsProjectFilterResource,
  getRenameConfig,
  getCreateDefaults,
  buildCreatePayload,
  buildEditFormFromItem,
} from "@/lib/master-data-helpers";

const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_BASE_URL?.trim() || "";

type LookupOption = { id: string; label: string };
type PopFilterOption = LookupOption & { regionId: string };
type ProjectFilterOption = LookupOption & { regionId: string; popId: string };
type ApprovalResponse = {
  approval_request?: {
    request_id?: string | null;
    id?: string | null;
  } | null;
};
type RelationMaps = {
  manufacturers: Record<string, string>;
  brands: Record<string, string>;
  provinces: Record<string, string>;
  projects: Record<string, string>;
  regions: Record<string, string>;
};
type BulkActionType = "delete" | "activate" | "deactivate" | "restore";
const DEVICE_ICON_OPTIONS = [
  { value: "HardDrive", label: "Generic Device" },
  { value: "Server", label: "OLT / Server" },
  { value: "Network", label: "Switch / Network" },
  { value: "Router", label: "Router" },
  { value: "Monitor", label: "ONT / Terminal" },
  { value: "Box", label: "Box / OTB" },
  { value: "Split", label: "Joint Closure" },
  { value: "Boxes", label: "Cabinet / ODC" },
  { value: "RadioTower", label: "ODP / Field Node" },
  { value: "Cable", label: "Cable" },
  { value: "CircleDot", label: "Node" },
];
const DEVICE_ICON_MAP: Record<string, LucideIcon> = {
  Box,
  Boxes,
  Cable,
  CircleDot,
  HardDrive,
  Monitor,
  Network,
  RadioTower,
  Router: RouterIcon,
  Server,
  Split,
};

function getDeviceIcon(iconName?: string | null) {
  return DEVICE_ICON_MAP[iconName || ""] || HardDrive;
}

function renderMasterForm(
  resource: string,
  form: Record<string, string>,
  setForm: (updater: (prev: Record<string, string>) => Record<string, string>) => void,
  lookups: { manufacturers: LookupOption[]; brands: LookupOption[]; provinces: LookupOption[]; assetTypes: LookupOption[] },
  _fieldErrors: Record<string, string>,
  _setFieldError: (field: string, msg: string) => void,
  _clearFieldError: (field: string) => void,
  _onBlur: ((field: { key: string; isKeyField?: boolean }, value: string) => void) | undefined,
  isEdit: boolean,
  _rows: GenericItem[],
  _currentEditId: string | undefined,
  t: TFn,
) {
  const config = MASTER_DATA_FORM_CONFIG[resource];
  if (!config) return null;

  const onBlurInternal = (field: { key: string; isKeyField?: boolean }, value: string) => {
    if (_onBlur) _onBlur(field, value);
    if (field.isKeyField && value.trim() && config.keyField) {
      const match = _rows.find((item) => {
        const itemVal = String(item[config.keyField ?? ""] ?? "").trim().toLowerCase();
        const targetVal = value.trim().toLowerCase();
        return itemVal === targetVal && item.id !== _currentEditId;
      });
      if (match) {
        _setFieldError(field.key, t("dataList.alreadyRegistered", { value: value.trim() }));
      }
    }
  };

  const lookupOptions: LookupOptions = {
    manufacturers: lookups.manufacturers,
    brands: lookups.brands,
    provinces: lookups.provinces,
    assetTypes: lookups.assetTypes,
  };

  return (
    <MasterDataFormFields
      fields={config.fields}
      form={form}
      setForm={setForm}
      fieldErrors={_fieldErrors}
      setFieldError={_setFieldError}
      clearFieldError={_clearFieldError}
      lookups={lookupOptions}
      onBlur={onBlurInternal}
      isEdit={isEdit}
    />
  );
}

export default function DataManagementListPage() {
  const { t, locale } = useTranslate();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const popQueryParam = searchParams.get("pop_id") || "__all";
  const projectQueryParam = searchParams.get("project_id") || "__all";
  const idsFilter = useMemo(
    () =>
      (searchParams.get("ids") || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    [searchParams],
  );
  const slug = (params?.slug || "").toLowerCase();
  const category = useMemo(() => getCategoryBySlug(slug), [slug]);
  const { token, me } = useSession();

  const [rows, setRows] = useState<GenericItem[]>([]);
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get("page") || "1");
    return Number.isFinite(p) && p > 0 ? p : 1;
  });
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [provinceFilter, setProvinceFilter] = useState(searchParams.get("province_id") || "__all");
  const [directionFilter, setDirectionFilter] = useState("__all");
  const [validationStatusFilter, setValidationStatusFilter] = useState(searchParams.get("validation_status") || "__all");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "__all");
  const [serviceTypeFilter, setServiceTypeFilter] = useState(searchParams.get("service_type") || "__all");
  const [popFilterOptions, setPopFilterOptions] = useState<PopFilterOption[]>([]);
  const [popFilterLoading, setPopFilterLoading] = useState(true);
  const [projectFilterOptions, setProjectFilterOptions] = useState<ProjectFilterOption[]>([]);
  const [projectFilterLoading, setProjectFilterLoading] = useState(true);
  const [archiveView, setArchiveView] = useState<"active" | "archived" | "all">("active");
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectingAllDataset, setIsSelectingAllDataset] = useState(false);
  const [serviceTypeOptions, setServiceTypeOptions] = useState<{ id: string; label: string }[]>([]);
  const [customerStatusCounts, setCustomerStatusCounts] = useState<CustomerStatusCounts | null>(null);
  const [customerStatusLoading, setCustomerStatusLoading] = useState(false);
  const [isFilterVisible, setIsFilterVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem("syntrix:device-list-filter-open");
      return saved === "true";
    } catch {
      return false;
    }
  });

  const toggleFilterVisibility = useCallback(() => {
    setIsFilterVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("syntrix:device-list-filter-open", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const [renameTarget, setRenameTarget] = useState<GenericItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<GenericItem | null>(null);
  const [bulkActionRequest, setBulkActionRequest] = useState<{ action: BulkActionType; count: number } | null>(null);
  const [downloadQrRequest, setDownloadQrRequest] = useState<{ type: "selected" | "filtered"; count: number } | null>(null);
  const [quickEditTarget, setQuickEditTarget] = useState<GenericItem | null>(null);
  const [quickEditForm, setQuickEditForm] = useState<Record<string, string>>({});
  const [quickEditError, setQuickEditError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createModeDialogOpen, setCreateModeDialogOpen] = useState<CreateModeDialogEntityType | null>(null);
  const [createForm, setCreateForm] = useState<Record<string, string>>({});
  const [createError, setCreateError] = useState("");
  const [ossSyncing, setOssSyncing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  function setFieldError(field: string, msg: string) {
    setFieldErrors((prev) => ({ ...prev, [field]: msg }));
  }
  function clearFieldError(field: string) {
    setFieldErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
  }

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), 5000);
    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 6000); // Error sedikit lebih lama (6 detik)
    return () => clearTimeout(timer);
  }, [error]);

  const [downloadingQr, setDownloadingQr] = useState(false);
  const [lookupOptions, setLookupOptions] = useState<{
    manufacturers: LookupOption[];
    brands: LookupOption[];
    provinces: LookupOption[];
    assetTypes: LookupOption[];
  }>({
    manufacturers: [],
    brands: [],
    provinces: [],
    assetTypes: [],
  });
  const [relationMaps, setRelationMaps] = useState<RelationMaps>({
    manufacturers: {},
    brands: {},
    provinces: {},
    projects: {},
    regions: {},
  });
  const [usageCheck, setUsageCheck] = useState<{
    total: number;
    by_type: Record<string, { count: number; sample: Array<{ id: string; label: string }> }>;
  } | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const forceDeleteRef = useRef(false);

  const isScopedRegionRole = me.role === "user_region" || me.role === "user_all_region";
  const regionScopeIds = useMemo(
    () =>
      isScopedRegionRole
        ? (me.app_user.user_region_scopes || [])
            .map((scope) => String(scope.region_id || "").trim())
            .filter(Boolean)
        : [],
    [me, isScopedRegionRole],
  );
  const explicitRegionId = (searchParams.get("region_id") || "").trim();
  const isExplicitRegionInScope = regionScopeIds.includes(explicitRegionId);
  const defaultScopedRegionId = regionScopeIds[0] || "";
  const effectiveRegionScopeId =
    isScopedRegionRole
      ? (isExplicitRegionInScope ? explicitRegionId : regionScopeIds.length === 1 ? defaultScopedRegionId : "")
      : explicitRegionId;
  const canWrite = canWriteResource(me.role, category?.resource || "");
  const canTraceTopology = me.role === "admin" || me.role === "user_all_region";
  const isMasterCategory = category?.group === "master";
  const canCreateMaster = canWrite && isMasterCategory && me.role === "admin";
  const canBulkToggleStatus = supportsIsActiveResource(category?.resource || "");
  const isSoftDeleteResource = supportsSoftDeleteResource(category?.resource || "");
  const supportsPopFilter = supportsPopFilterResource(category?.resource || "");
  const supportsProjectFilter = supportsProjectFilterResource(category?.resource || "");
  const supportsQrBulkDownload = category?.resource === "devices" || category?.resource === "customers";
  const isDeviceCategory = category?.resource === "devices";
  const renameConfig = getRenameConfig(category?.resource || "");
  const createDefaults = useMemo(() => getCreateDefaults(category?.resource || ""), [category?.resource]);

  // Device Summary Hook (ODP, ODC, OTB, OLT, Cable, etc.)
  const { data: odpSummary, loading: odpSummaryLoading, error: odpSummaryError } = useOdpSummary({
    regionScopeId: effectiveRegionScopeId,
    popId: popQueryParam !== "__all" && popQueryParam !== "__null__" ? popQueryParam : null,
    projectId: projectQueryParam !== "__all" ? projectQueryParam : null,
    deviceTypeKey: category?.deviceTypeKey || null,
    token,
    enabled: isDeviceCategory,
  });
  const handleFieldBlur = useCallback(
    async (field: { key: string; isKeyField?: boolean }, value: string) => {
      if (!field.isKeyField || !value.trim() || !category) return;
      try {
        const queryPath = `/${category.resource}?q=${encodeURIComponent(value.trim())}&limit=5`;
        const res = await apiFetch<PaginatedResponse<GenericItem>>(queryPath, { token });
        const match = (res.data || []).find((item) => {
          const itemVal = String(item[field.key] ?? "").trim().toLowerCase();
          const targetVal = value.trim().toLowerCase();
          const currentEditingId = quickEditTarget?.id || undefined;
          return itemVal === targetVal && item.id !== currentEditingId;
        });
        if (match) {
          setFieldError(field.key, t("dataList.alreadyRegistered", { value: value.trim() }));
        }
      } catch {
        // Ignored on blur error
      }
    },
    [category, token, quickEditTarget],
  );
  const selectedPopLabel = useMemo(() => {
    if (popQueryParam === "__null__") return t("dataList.unassignedPop");
    return popFilterOptions.find((option) => option.id === popQueryParam)?.label || "";
  }, [popQueryParam, popFilterOptions, t]);
  const selectedProjectLabel = useMemo(
    () => projectFilterOptions.find((option) => option.id === projectQueryParam)?.label || "",
    [projectQueryParam, projectFilterOptions],
  );
  const popLabelById = useMemo(
    () =>
      popFilterOptions.reduce<Record<string, string>>((accumulator, option) => {
        accumulator[option.id] = option.label;
        return accumulator;
      }, {}),
    [popFilterOptions],
  );
  const listDisplayLookups = useMemo<DeviceListLookupMaps>(
    () => ({
      pops: popLabelById,
      regions: relationMaps.regions,
      projects: relationMaps.projects,
      manufacturers: relationMaps.manufacturers,
      brands: relationMaps.brands,
    }),
    [popLabelById, relationMaps],
  );
  const filterGridClass = "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (supportsPopFilter && popQueryParam !== "__all") count++;
    if (supportsProjectFilter && projectQueryParam !== "__all") count++;
    if (validationStatusFilter !== "__all") count++;
    if (statusFilter !== "__all") count++;
    if (serviceTypeFilter !== "__all") count++;
    if (category?.resource === "cities" && provinceFilter !== "__all") count++;
    if (category?.resource === "topologyRelationRules" && directionFilter !== "__all") count++;
    if (isSoftDeleteResource && archiveView !== "active") count++;
    if (idsFilter.length > 0) count++;
    return count;
  }, [
    search,
    supportsPopFilter,
    popQueryParam,
    supportsProjectFilter,
    projectQueryParam,
    validationStatusFilter,
    statusFilter,
    serviceTypeFilter,
    category?.resource,
    provinceFilter,
    directionFilter,
    isSoftDeleteResource,
    archiveView,
    idsFilter.length,
  ]);
  const applyPopFilter = useCallback(
    (nextValue: string) => {
      setSelectedIds(new Set());
      setPage(1);

      const nextParams = new URLSearchParams(queryString);
      if (nextValue && nextValue !== "__all") nextParams.set("pop_id", nextValue);
      else nextParams.delete("pop_id");
      nextParams.delete("project_id");

      const nextQuery = nextParams.toString();
      if (nextQuery === queryString) return;
      router.replace(`/data-management/list/${slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
    },
    [queryString, router, slug],
  );
  const applyProjectFilter = useCallback(
    (nextValue: string) => {
      setSelectedIds(new Set());
      setPage(1);

      const nextParams = new URLSearchParams(queryString);
      if (nextValue && nextValue !== "__all") nextParams.set("project_id", nextValue);
      else nextParams.delete("project_id");

      const nextQuery = nextParams.toString();
      if (nextQuery === queryString) return;
      router.replace(`/data-management/list/${slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
    },
    [queryString, router, slug],
  );
  const resetListFilters = useCallback(() => {
    setSearch("");
    setSearchInput("");
    setProvinceFilter("__all");
    setDirectionFilter("__all");
    setValidationStatusFilter("__all");
    setStatusFilter("__all");
    setServiceTypeFilter("__all");
    setArchiveView("active");
    setSelectedIds(new Set());
    setPage(1);

    const nextParams = new URLSearchParams(queryString);
    nextParams.delete("pop_id");
    nextParams.delete("project_id");
    nextParams.delete("province_id");
    nextParams.delete("ids");
    nextParams.delete("validation_status");
    nextParams.delete("status");
    nextParams.delete("service_type");
    const nextQuery = nextParams.toString();
    if (nextQuery === queryString) return;
    router.replace(`/data-management/list/${slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
  }, [queryString, router, slug]);

  const applySelectionFilter = useCallback(() => {
    if (selectedIds.size === 0) return;
    const merged = new Set(idsFilter);
    selectedIds.forEach((id) => merged.add(id));
    setSearch("");
    setSearchInput("");
    setPage(1);

    const nextParams = new URLSearchParams(queryString);
    nextParams.set("ids", Array.from(merged).join(","));
    const nextQuery = nextParams.toString();
    router.replace(`/data-management/list/${slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
  }, [idsFilter, queryString, router, selectedIds, slug]);

  const clearSelectionFilter = useCallback(() => {
    const nextParams = new URLSearchParams(queryString);
    nextParams.delete("ids");
    const nextQuery = nextParams.toString();
    if (nextQuery === queryString) return;
    router.replace(`/data-management/list/${slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
  }, [queryString, router, slug]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    const term = debouncedSearch.trim();
    if (term === search) return;
    setSearch(term);
    setPage(1);
  }, [debouncedSearch, search]);

  const navigateToPage = useCallback(
    (nextPage: number) => {
      const targetPage = Math.max(1, nextPage);
      setPage(targetPage);
      const nextParams = new URLSearchParams(searchParams.toString());
      if (targetPage > 1) {
        nextParams.set("page", String(targetPage));
      } else {
        nextParams.delete("page");
      }
      const nextQuery = nextParams.toString();
      router.replace(`/data-management/list/${slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
    },
    [router, searchParams, slug],
  );

  // Baca page dari URL HANYA saat searchParams berubah dari eksternal (browser back/forward)
  const lastKnownUrlPageRef = useRef(searchParams.get("page"));
  useEffect(() => {
    const currentUrlPageStr = searchParams.get("page");
    if (currentUrlPageStr !== lastKnownUrlPageRef.current) {
      lastKnownUrlPageRef.current = currentUrlPageStr;
      const urlPage = Number(currentUrlPageStr || "1");
      if (Number.isFinite(urlPage) && urlPage > 0) {
        setPage(urlPage);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (category?.supportsBulkImport && searchParams.get("triggerCreate") === "true") {
      const entityType = slugToEntityType(category.slug);
      if (entityType) {
        setCreateModeDialogOpen(entityType);
      } else {
        setCreateOpen(true);
      }
      const nextParams = new URLSearchParams(window.location.search);
      nextParams.delete("triggerCreate");
      const nextQuery = nextParams.toString();
      router.replace(`/data-management/list/${category.slug}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
    }
  }, [category, searchParams, router]);

  useEffect(() => {
    if (!category) return;
    const activeCategory = category;
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError("");
      try {
        const basePath = buildCategoryApiPath(activeCategory, {
          page,
          limit,
          q: search,
          regionScopeId: effectiveRegionScopeId,
          popId: supportsPopFilter && popQueryParam !== "__all" && popQueryParam !== "__null__" ? popQueryParam : undefined,
          projectId: supportsProjectFilter && projectQueryParam !== "__all" ? projectQueryParam : undefined,
          ids: search ? undefined : idsFilter,
          validationStatus: validationStatusFilter,
          status: statusFilter,
          serviceType: serviceTypeFilter,
        });
        let path =
          activeCategory.resource === "cities" && provinceFilter !== "__all"
            ? `${basePath}&province_id=${encodeURIComponent(provinceFilter)}`
            : activeCategory.resource === "topologyRelationRules" && directionFilter !== "__all"
            ? `${basePath}&direction=${encodeURIComponent(directionFilter)}`
            : basePath;
        if (isSoftDeleteResource && archiveView !== "active") {
          path = `${path}&include_deleted=true`;
        }

        const result = await apiFetch<PaginatedResponse<GenericItem>>(
          path,
          { token },
        );
        if (cancelled) return;
        let nextRows = result.data || [];
        if (isSoftDeleteResource && archiveView === "archived") {
          nextRows = nextRows.filter((item) => isArchived(item));
        }
        setRows(nextRows);
        setTotal(archiveView === "active" ? (result.meta?.total ?? nextRows.length) : nextRows.length);
      } catch (err) {
        if (cancelled) return;
        setError((err as Error).message || t("dataList.loadFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [category, token, page, limit, search, effectiveRegionScopeId, provinceFilter, refreshSeed, archiveView, isSoftDeleteResource, supportsPopFilter, popQueryParam, supportsProjectFilter, projectQueryParam, idsFilter, validationStatusFilter, statusFilter, serviceTypeFilter, directionFilter, t]);

  const popCustomerTotal = useMemo(() => {
    if (category?.resource !== "pops") return undefined;
    return rows.reduce((sum, p) => sum + Number(p.customer_count || 0), 0);
  }, [category?.resource, rows]);

  useEffect(() => {
    if (!supportsPopFilter) {
      setPopFilterOptions([]);
      setPopFilterLoading(false);
      return;
    }

    let cancelled = false;
    async function loadPopFilterOptions() {
      setPopFilterLoading(true);
      try {
        const query = new URLSearchParams({ page: "1", limit: "500" });
        if (effectiveRegionScopeId) query.set("region_id", effectiveRegionScopeId);
        const result = await apiFetch<PaginatedResponse<GenericItem>>(`/pops?${query.toString()}`, { token });
        if (cancelled) return;
        setPopFilterOptions(
          (result.data || []).map((item) => ({
            id: String(item.id),
            label: [item.pop_name, item.pop_code || item.pop_id].filter(Boolean).join(" | ") || t("dataList.popUnavailable"),
            regionId: String(item.region_id || ""),
          })),
        );
      } catch {
        if (!cancelled) setPopFilterOptions([]);
      } finally {
        if (!cancelled) setPopFilterLoading(false);
      }
    }

    void loadPopFilterOptions();
    return () => {
      cancelled = true;
    };
  }, [effectiveRegionScopeId, supportsPopFilter, token]);

  useEffect(() => {
    if (!supportsPopFilter || popQueryParam === "__all" || popQueryParam === "__null__" || popFilterLoading) return;
    const selectedPop = popFilterOptions.find((option) => option.id === popQueryParam);
    if (!selectedPop) {
      applyPopFilter("__all");
      return;
    }
    if (effectiveRegionScopeId && selectedPop.regionId && selectedPop.regionId !== effectiveRegionScopeId) {
      applyPopFilter("__all");
    }
  }, [applyPopFilter, effectiveRegionScopeId, supportsPopFilter, popQueryParam, popFilterLoading, popFilterOptions]);

  useEffect(() => {
    if (!supportsProjectFilter) {
      setProjectFilterOptions([]);
      setProjectFilterLoading(false);
      return;
    }

    let cancelled = false;
    async function loadProjectFilterOptions() {
      setProjectFilterLoading(true);
      try {
        const query = new URLSearchParams({ page: "1", limit: "500" });
        if (effectiveRegionScopeId) query.set("region_id", effectiveRegionScopeId);
        if (supportsPopFilter && popQueryParam !== "__all" && popQueryParam !== "__null__") query.set("pop_id", popQueryParam);
        const result = await apiFetch<PaginatedResponse<GenericItem>>(`/projects?${query.toString()}`, { token });
        if (cancelled) return;
        const options = (result.data || []).map((item) => ({
          id: String(item.id),
          label: [item.project_name, item.project_code || item.project_id].filter(Boolean).join(" | ") || t("dataList.projectUnavailable"),
          regionId: String(item.region_id || ""),
          popId: String(item.pop_id || ""),
        }));
        setProjectFilterOptions(options);
        setRelationMaps((previous) => ({
          ...previous,
          projects: options.reduce<Record<string, string>>((accumulator, option) => {
            accumulator[option.id] = option.label;
            return accumulator;
          }, {}),
        }));
      } catch {
        if (!cancelled) setProjectFilterOptions([]);
      } finally {
        if (!cancelled) setProjectFilterLoading(false);
      }
    }

    void loadProjectFilterOptions();
    return () => {
      cancelled = true;
    };
  }, [effectiveRegionScopeId, supportsProjectFilter, supportsPopFilter, popQueryParam, token]);

  useEffect(() => {
    if (!supportsProjectFilter || projectQueryParam === "__all" || projectFilterLoading) return;
    const selectedProject = projectFilterOptions.find((option) => option.id === projectQueryParam);
    if (!selectedProject) {
      applyProjectFilter("__all");
      return;
    }
    if (effectiveRegionScopeId && selectedProject.regionId && selectedProject.regionId !== effectiveRegionScopeId) {
      applyProjectFilter("__all");
      return;
    }
    if (supportsPopFilter && popQueryParam !== "__all" && selectedProject.popId && selectedProject.popId !== popQueryParam) {
      applyProjectFilter("__all");
    }
  }, [applyProjectFilter, effectiveRegionScopeId, supportsProjectFilter, supportsPopFilter, projectQueryParam, projectFilterLoading, projectFilterOptions, popQueryParam]);

  useEffect(() => {
    if (category?.resource !== "customers") {
      setServiceTypeOptions([]);
      return;
    }
    let cancelled = false;
    async function loadServiceTypeOptions() {
      try {
        const result = await apiFetch<PaginatedResponse<GenericItem>>("/serviceTypes?page=1&limit=200", { token });
        if (cancelled) return;
        setServiceTypeOptions(
          (result.data || [])
            .map((item) => ({ id: String(item.service_type_name || item.id), label: String(item.service_type_name || item.id) }))
            .sort((a, b) => a.label.localeCompare(b.label, "id")),
        );
      } catch {
        if (!cancelled) setServiceTypeOptions([]);
      }
    }
    void loadServiceTypeOptions();
    return () => {
      cancelled = true;
    };
  }, [category?.resource, token]);

  useEffect(() => {
    if (category?.resource !== "customers") {
      setCustomerStatusCounts(null);
      return;
    }
    let cancelled = false;
    async function loadCustomerStatusCounts() {
      setCustomerStatusLoading(true);
      const regionSuffix = effectiveRegionScopeId ? `&region_id=${encodeURIComponent(effectiveRegionScopeId)}` : "";
      try {
        const entries = await Promise.all(
          CUSTOMER_STATUSES.map(async (status) => {
            const result = await apiFetch<PaginatedResponse<GenericItem>>(
              `/customers?page=1&limit=1&status=${status}${regionSuffix}`,
              { token },
            );
            return [status, result.meta?.total ?? result.data?.length ?? 0] as const;
          }),
        );
        if (!cancelled) setCustomerStatusCounts(Object.fromEntries(entries));
      } catch {
        if (!cancelled) setCustomerStatusCounts(null);
      } finally {
        if (!cancelled) setCustomerStatusLoading(false);
      }
    }
    void loadCustomerStatusCounts();
    return () => {
      cancelled = true;
    };
  }, [category?.resource, effectiveRegionScopeId, refreshSeed, token]);

  useEffect(() => {
    if (!createOpen) return;
    setCreateForm(createDefaults);
    setCreateError("");
  }, [createDefaults, createOpen]);

  useEffect(() => {
    if (category?.resource === "cities") {
      setPage(1);
    }
  }, [provinceFilter, category?.resource]);

  useEffect(() => {
    if ((!createOpen && !quickEditTarget) || !category) return;
    const activeCategory = category;

    async function loadLookups() {
      try {
        const tasks: Array<Promise<void>> = [];
        const next = {
          manufacturers: [] as LookupOption[],
          brands: [] as LookupOption[],
          provinces: [] as LookupOption[],
          assetTypes: [] as LookupOption[],
        };

        if (activeCategory.resource === "brands" || activeCategory.resource === "assetModels") {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/manufacturers?page=1&limit=200", { token }).then((res) => {
              next.manufacturers = (res.data || []).map((item) => ({
                id: String(item.id),
                label: String(item.manufacturer_name || item.manufacturer_code || t("dataList.manufacturerUnavailable")),
              }));
            }),
          );
        }
        if (activeCategory.resource === "assetModels") {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/brands?page=1&limit=200", { token }).then((res) => {
              next.brands = (res.data || []).map((item) => ({
                id: String(item.id),
                label: String(item.brand_name || item.brand_code || t("dataList.brandUnavailable")),
              }));
            }),
          );
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/assetTypes?page=1&limit=200", { token }).then((res) => {
              next.assetTypes = (res.data || []).map((item) => ({
                id: String(item.id),
                label: String(item.type_name || item.type_code || t("dataList.assetTypeUnavailable")),
              }));
            }),
          );
        }
        if (activeCategory.resource === "cities") {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/provinces?page=1&limit=200", { token }).then((res) => {
              next.provinces = (res.data || []).map((item) => ({
                id: String(item.id),
                label: String(item.province_name || t("dataList.provinceUnavailable")),
              }));
            }),
          );
        }

        if (!tasks.length) return;
        await Promise.all(tasks);
        setLookupOptions(next);
      } catch {
        setLookupOptions({
          manufacturers: [],
          brands: [],
          provinces: [],
          assetTypes: [],
        });
      }
    }

    void loadLookups();
  }, [createOpen, quickEditTarget, category, token]);

  useEffect(() => {
    if (!category) return;
    const needsManufacturer = category.resource === "brands";
    const needsBrand = category.resource === "assetModels";
    const needsProvince = category.resource === "cities";
    const needsRegion =
      category.resource === "devices" ||
      category.resource === "customers" ||
      category.resource === "poles";
    if (!needsManufacturer && !needsBrand && !needsProvince && !needsRegion) {
      setRelationMaps((previous) => ({ ...previous, manufacturers: {}, brands: {}, provinces: {}, regions: {} }));
      return;
    }

    let cancelled = false;
    async function loadRelationMaps() {
      try {
        const next = { manufacturers: {}, brands: {}, provinces: {}, regions: {} } as Omit<RelationMaps, "projects">;
        const tasks: Array<Promise<void>> = [];

        if (needsManufacturer) {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/manufacturers?page=1&limit=300", { token }).then((res) => {
              (res.data || []).forEach((item) => {
                next.manufacturers[String(item.id)] = String(item.manufacturer_name || item.manufacturer_code || t("dataList.manufacturerUnavailable"));
              });
            }),
          );
        }
        if (needsBrand) {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/brands?page=1&limit=300", { token }).then((res) => {
              (res.data || []).forEach((item) => {
                next.brands[String(item.id)] = String(item.brand_name || item.brand_code || t("dataList.brandUnavailable"));
              });
            }),
          );
        }
        if (needsProvince) {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/provinces?page=1&limit=300", { token }).then((res) => {
              (res.data || []).forEach((item) => {
                next.provinces[String(item.id)] = String(item.province_name || t("dataList.provinceUnavailable"));
              });
            }),
          );
        }
        if (needsRegion) {
          tasks.push(
            apiFetch<PaginatedResponse<GenericItem>>("/regions?page=1&limit=300", { token }).then((res) => {
              (res.data || []).forEach((item) => {
                next.regions[String(item.id)] = String(
                  [item.region_name, item.region_code].filter(Boolean).join(" | ") || item.region_name || item.region_code || "-",
                );
              });
            }),
          );
        }

        await Promise.all(tasks);
        if (!cancelled) setRelationMaps((previous) => ({ ...previous, ...next }));
      } catch {
        if (!cancelled) setRelationMaps((previous) => ({ ...previous, manufacturers: {}, brands: {}, provinces: {}, regions: {} }));
      }
    }

    void loadRelationMaps();
    return () => {
      cancelled = true;
    };
  }, [category, token]);

  // Reset selection only when filter criteria change (preserve selection across pagination).
  // Adjusted during render, not in an effect, so the stale selection never paints.
  const selectionFilterKey = [slug, search, provinceFilter, directionFilter, validationStatusFilter, statusFilter, serviceTypeFilter, popQueryParam, projectQueryParam, archiveView].join("|");
  const [lastSelectionFilterKey, setLastSelectionFilterKey] = useState(selectionFilterKey);
  if (selectionFilterKey !== lastSelectionFilterKey) {
    setLastSelectionFilterKey(selectionFilterKey);
    setSelectedIds(new Set());
  }

  const allCurrentRowsSelected = rows.length > 0 && rows.every((row) => selectedIds.has(row.id));
  const someCurrentRowsSelected = rows.some((row) => selectedIds.has(row.id));
  const allDatasetSelected = total > 0 && selectedIds.size >= total;

  const handleToggleSelectCurrentPage = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allCurrentRowsSelected) {
        rows.forEach((row) => next.delete(row.id));
      } else {
        rows.forEach((row) => next.add(row.id));
      }
      return next;
    });
  }, [allCurrentRowsSelected, rows]);

  const handleSelectAllDataset = useCallback(async () => {
    if (!category || total <= 0) return;
    setIsSelectingAllDataset(true);
    setError("");
    try {
      const PAGE_CHUNK_SIZE = 500;
      const totalPages = Math.max(1, Math.ceil(total / PAGE_CHUNK_SIZE));
      const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

      const fetchPage = async (pageNumber: number) => {
        const basePath = buildCategoryApiPath(category, {
          page: pageNumber,
          limit: PAGE_CHUNK_SIZE,
          q: search,
          regionScopeId: effectiveRegionScopeId,
          popId: supportsPopFilter && popQueryParam !== "__all" && popQueryParam !== "__null__" ? popQueryParam : undefined,
          projectId: supportsProjectFilter && projectQueryParam !== "__all" ? projectQueryParam : undefined,
          validationStatus: validationStatusFilter,
        });
        let finalPath =
          category.resource === "cities" && provinceFilter !== "__all"
            ? `${basePath}&province_id=${encodeURIComponent(provinceFilter)}`
            : category.resource === "topologyRelationRules" && directionFilter !== "__all"
            ? `${basePath}&direction=${encodeURIComponent(directionFilter)}`
            : basePath;
        if (isSoftDeleteResource && archiveView !== "active") {
          finalPath = `${finalPath}&include_deleted=true`;
        }
        return apiFetch<PaginatedResponse<GenericItem>>(finalPath, { token });
      };

      const allFetchedRows: GenericItem[] = [];
      const BATCH_CONCURRENCY = 4;
      for (let i = 0; i < pageNumbers.length; i += BATCH_CONCURRENCY) {
        const batch = pageNumbers.slice(i, i + BATCH_CONCURRENCY);
        const batchResults = await Promise.all(batch.map((p) => fetchPage(p)));
        batchResults.forEach((res) => {
          if (res.data) allFetchedRows.push(...res.data);
        });
      }

      let filteredRows = allFetchedRows;
      if (isSoftDeleteResource && archiveView === "archived") {
        filteredRows = filteredRows.filter((item) => isArchived(item));
      }
      const allIds = new Set<string>();
      filteredRows.forEach((item) => allIds.add(String(item.id)));
      setSelectedIds(allIds);
    } catch (err) {
      setError((err as Error).message || t("dataList.loadFailed"));
    } finally {
      setIsSelectingAllDataset(false);
    }
  }, [
    archiveView,
    category,
    directionFilter,
    effectiveRegionScopeId,
    isSoftDeleteResource,
    popQueryParam,
    projectQueryParam,
    provinceFilter,
    search,
    supportsPopFilter,
    supportsProjectFilter,
    t,
    token,
    total,
    validationStatusFilter,
  ]);

  const selectAllHeader = useMemo(
    () => (
      <div className="flex items-center gap-1 justify-center" onClick={(event) => event.stopPropagation()} role="presentation">
        <input
          type="checkbox"
          checked={allDatasetSelected || allCurrentRowsSelected}
          ref={(node) => {
            if (!node) return;
            node.indeterminate =
              (!allCurrentRowsSelected && someCurrentRowsSelected) ||
              (allCurrentRowsSelected && !allDatasetSelected && total > rows.length);
          }}
          onChange={allDatasetSelected ? () => setSelectedIds(new Set()) : handleToggleSelectCurrentPage}
          aria-label={t("deviceList.bulk.selectAll")}
          title={
            allDatasetSelected
              ? t("deviceList.bulk.clear")
              : allCurrentRowsSelected
              ? t("deviceList.bulk.clearPage")
              : t("deviceList.bulk.selectAllPage", { count: String(rows.length) })
          }
          className="size-4 cursor-pointer rounded border-input bg-background text-primary"
        />
        {total > rows.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="size-4 inline-flex items-center justify-center rounded hover:bg-muted/80 text-muted-foreground hover:text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50"
                title={t("deviceList.bulk.selectAll")}
              >
                <ChevronDown className="size-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem onClick={handleToggleSelectCurrentPage}>
                <CheckSquare className="mr-2 size-3.5" />
                <span>
                  {allCurrentRowsSelected
                    ? t("deviceList.bulk.clearPage")
                    : t("deviceList.bulk.selectAllPage", { count: String(rows.length) })}
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void handleSelectAllDataset()}
                disabled={isSelectingAllDataset || allDatasetSelected}
                aria-busy={isSelectingAllDataset}
              >
                {isSelectingAllDataset ? (
                  <Loader2 className="mr-2 size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="mr-2 size-3.5 text-primary" />
                )}
                <span>
                  {allDatasetSelected
                    ? t("deviceList.bulk.allDataSelected", { count: String(total) })
                    : t("deviceList.bulk.selectAllData", { count: String(total) })}
                </span>
              </DropdownMenuItem>
              {selectedIds.size > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setSelectedIds(new Set())}>
                    <X className="mr-2 size-3.5" />
                    <span>{t("deviceList.bulk.clear")}</span>
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    ),
    [
      allCurrentRowsSelected,
      allDatasetSelected,
      handleSelectAllDataset,
      handleToggleSelectCurrentPage,
      isSelectingAllDataset,
      rows.length,
      selectedIds.size,
      someCurrentRowsSelected,
      t,
      total,
    ],
  );

  const [headers, defaultColumnVisibility] = useMemo(() => {
    const h: ReactNode[] = (() => {
      if (!category) return [];
      if (category.resource === "pops") return [selectAllHeader, "POP ID", "Code", "Name", "Pelanggan", "Status", "Updated"];
      if (category.resource === "devices") {
        const typeKey = String(category.deviceTypeKey || "").toUpperCase();
        if (typeKey === "CABLE") {
          return [selectAllHeader, "Device ID", "Name", "Type", "Kategori", "Core", "Panjang", "POP", "Status", "Validation", "Updated"];
        }
        if (typeKey === "ODP") {
          return [selectAllHeader, t("deviceList.col.deviceId"), t("deviceList.col.name"), t("deviceList.col.port"), t("deviceList.col.portSplit"), t("deviceList.col.splitter"), t("deviceList.col.pop"), t("deviceList.col.status"), t("deviceList.col.validation"), t("deviceList.col.updated")];
        }
        if (typeKey === "ODC") {
          return [selectAllHeader, t("deviceList.col.deviceId"), t("deviceList.col.name"), t("deviceList.col.corePort"), t("deviceList.col.splitter"), t("deviceList.col.pop"), t("deviceList.col.status"), t("deviceList.col.validation"), t("deviceList.col.updated")];
        }
        if (typeKey === "OTB" || typeKey === "JC") {
          return [selectAllHeader, "Device ID", "Name", "Type", "Core", "POP", "Status", "Validation", "Updated"];
        }
        if (typeKey === "OLT" || typeKey === "SWITCH" || typeKey === "ROUTER") {
          return [selectAllHeader, "Device ID", "Name", "Type", "Port", "POP", "Status", "Validation", "Updated"];
        }
        if (typeKey === "ONT") {
          return [selectAllHeader, "Device ID", "Name", "Type", "Serial Number", "POP", "Status", "Validation", "Updated"];
        }
        return [selectAllHeader, "Device ID", "Name", "Type", "POP", "Status", "Validation", "Updated"];
      }
      if (category.resource === "poles") return [selectAllHeader, "Pole ID", "Pole Number", "Region", "POP", "Status", "Updated"];
      if (category.resource === "customers") return [selectAllHeader, t("deviceList.col.cid"), t("deviceList.col.name"), t("deviceList.col.service"), t("deviceList.col.pop"), t("deviceList.col.status"), t("deviceList.col.updated")];
      if (category.resource === "routes") return [selectAllHeader, "Route ID", "Route Name", "Region", "POP", "Status", "Updated"];
      if (category.resource === "regions") return [selectAllHeader, "Region ID", "Inventory Code", "Region Name", "Color", "Updated"];
      if (category.resource === "deviceTypes") return [selectAllHeader, "Icon", "Type Key", "Type Name", "Group", "Topology Role", "Layout", "Assignable", "Status", "Updated"];
      if (category.resource === "topologyRelationRules") return [selectAllHeader, "Source", "Direction", "Allowed Peer", "Role", "Same POP", "Required on Create", "Status", "Updated"];
      if (category.resource === "linkBudgetParameters") return [selectAllHeader, "Key", "Label", "Value", "Unit", "Status", "Updated"];
      if (category.resource === "popTypes") return [selectAllHeader, "Code", "POP Type", "Status", "Updated"];
      if (category.resource === "routeTypes") return [selectAllHeader, "Code", "Route Type", "Status", "Updated"];
      if (category.resource === "cableTypes") return [selectAllHeader, "Code", "Cable Type", "Role", "Core Count", "1310nm", "Status", "Updated"];
      if (category.resource === "closureTypes") return [selectAllHeader, "Code", "Closure Type", "Max Core", "Environment", "Tray", "Status", "Updated"];
      if (category.resource === "coreCapacities") return [selectAllHeader, "Value", "Label", "Description", "Route Types", "Status", "Updated"];
      if (category.resource === "deviceCoreCapacities") return [selectAllHeader, "Value", "Label", "Description", "Device Types", "Status", "Updated"];
      if (category.resource === "odpTypes") return [selectAllHeader, "Code", "ODP Type", "Status", "Updated"];
      if (category.resource === "installationTypes") return [selectAllHeader, "Code", "Installation Type", "Status", "Updated"];
      if (category.resource === "serviceTypes") return [selectAllHeader, "Code", "Service Type", "Status", "Updated"];
      if (category.resource === "tenants") return [selectAllHeader, "Code", "Tenant", "Status", "Updated"];
      if (category.resource === "manufacturers") return [selectAllHeader, "Code", "Manufacturer", "Updated"];
      if (category.resource === "brands") return [selectAllHeader, "Code", "Brand", "Manufacturer", "Updated"];
      if (category.resource === "assetModels") return [selectAllHeader, "Code", "Model", "Brand", "Updated"];
      if (category.resource === "splitterProfiles") return [selectAllHeader, "Ratio", "Input", "Output", "Loss (dB)", "Device Types", "Status", "Updated"];
      if (category.resource === "provinces") return [selectAllHeader, "Province", "Status", "Updated"];
      if (category.resource === "cities") return [selectAllHeader, "Code", "City", "Province", "Updated"];
      return [selectAllHeader, "Project ID", "Project Name", "Status", "Region", "POP", "Updated"];
    })();
    const vis: Record<string, boolean> = {};
    h.forEach((_, index) => { vis[`col_${index}`] = index !== 0; });
    return [h, h.length ? vis : undefined] as const;
  }, [category, selectAllHeader, t]);

  const tableRows = useMemo(() => {
    if (!category) return [];
    return rows.map((item) => {
      const display = buildDeviceListDisplay(item, listDisplayLookups);
      const selectCell = (
        <div className="flex items-center justify-center" onClick={(event) => event.stopPropagation()} role="presentation">
          <input
            type="checkbox"
            checked={selectedIds.has(item.id)}
            onChange={(event) => {
              const checked = event.target.checked;
              setSelectedIds((prev) => {
                const next = new Set(prev);
                if (checked) next.add(item.id);
                else next.delete(item.id);
                return next;
              });
            }}
            aria-label={`Select ${category.label} ${pick(item, ["pop_name", "device_name", "project_name", "route_name", "customer_name", "pole_number", "id"])}`}
            className="size-4 cursor-pointer rounded border-input bg-background text-primary"
          />
        </div>
      );

      if (category.resource === "pops") {
        const customerCount = Number(item.customer_count ?? 0);
        const customerListHref = `/data-management/list/customer?pop_id=${encodeURIComponent(item.id)}`;
        return [
          selectCell,
          pick(item, ["pop_id"]),
          pick(item, ["pop_code"]),
          pick(item, ["pop_name", "name"]),
          (
            <Link
              key={`pop-cust-${item.id}`}
              href={customerListHref}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-full border border-border/50 bg-muted/30 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground hover:border-primary/60 hover:bg-primary/10 transition-colors"
            >
              <Users className="size-3 text-muted-foreground" />
              {customerCount.toLocaleString("id-ID")}
            </Link>
          ),
          pick(item, ["status_pop", "status"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "devices") {
        const validationStatus = getDeviceDisplayValidationStatus(item);
        const validation = mapValidationStatus(validationStatus);
        const validationTitle = getDeviceValidationTitle(item, validation.label);
        const typeKey = String(category.deviceTypeKey || "").toUpperCase();
        const totalPorts = Number(item.total_ports ?? 0) || (Number(item.feeder_port_count ?? 0) + Number(item.distribution_port_count ?? 0));
        const usedPorts = Number(item.used_ports ?? 0);
        const portCell = totalPorts > 0 ? `${usedPorts}/${totalPorts}` : "-";
        const totalCores = Number(item.capacity_core ?? 0);
        const usedCores = Number(item.used_core ?? 0);
        const coreCell = totalCores > 0 ? `${usedCores}/${totalCores}` : "-";
        const cableLength = Number(item.cable_length_m ?? 0);
        const lengthCell = cableLength > 0 ? `${cableLength.toLocaleString("id-ID")} m` : "-";

        const baseCells = [
          selectCell,
          <div key={`device-id-${item.id}`} className="font-mono text-xs tabular-nums">{pick(item, ["device_id"])}</div>,
          <div key={`device-name-${item.id}`} className="min-w-0">
            <p className="truncate font-medium">{pick(item, ["device_name", "name"])}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">{pick(item, ["device_type_key"])}</p>
          </div>,
        ];
        const extraCells = (() => {
          if (typeKey === "CABLE") return [pick(item, ["route_type"]), coreCell, lengthCell];
          if (typeKey === "ODP") {
            const feeder = Number(item.feeder_port_count ?? 0);
            const distribution = Number(item.distribution_port_count ?? 0);
            const splitLabel = pick(item, ["splitter_ratio"]);
            return [
              <div key={`port-${item.id}`} className="font-mono text-xs tabular-nums">
                {portCell} <span className="text-muted-foreground/60">· {usedPorts}</span>
              </div>,
              <div key={`port-split-${item.id}`} className="font-mono text-xs tabular-nums">
                {feeder || distribution ? `${feeder}/${distribution}` : "-"}
              </div>,
              splitLabel !== "-" ? <span key={`splitter-${item.id}`} className="font-mono text-xs tabular-nums">{splitLabel}</span> : "-",
            ];
          }
          if (typeKey === "ODC") return [coreCell !== "-" ? coreCell : portCell, pick(item, ["splitter_ratio"])];
          if (typeKey === "OTB" || typeKey === "JC") return [coreCell];
          if (typeKey === "OLT" || typeKey === "SWITCH" || typeKey === "ROUTER") return [portCell];
          if (typeKey === "ONT") return [pick(item, ["serial_number"])];
          return [];
        })();
        const remainingCells = [
          display.pop,
          <span
            key={`status-${item.id}`}
            className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${toneClassNameForStatus(pick(item, ["status"]))}`}
          >
            {pick(item, ["status"])}
          </span>,
          <span key={`validation-${item.id}`} title={validationTitle} className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${validation.className}`}>{validation.label}</span>,
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
        return [...baseCells, ...extraCells, ...remainingCells];
      }
      if (category.resource === "poles") {
        return [
          selectCell,
          pick(item, ["pole_id"]),
          pick(item, ["pole_number", "name"]),
          display.region,
          display.pop,
          pick(item, ["status"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "customers") {
        return [
          selectCell,
          <span key={`cid-${item.id}`} className="font-mono tabular-nums">{pick(item, ["customer_number"])}</span>,
          <div key={`cust-${item.id}`} className="min-w-0">
            <p className="truncate font-medium">{pick(item, ["customer_name", "name"])}</p>
            <p className="truncate text-xs text-muted-foreground">
              {[pick(item, ["address"]), pick(item, ["contact_phone"])].filter((value) => value !== "-").join(" · ") || "-"}
            </p>
          </div>,
          pick(item, ["service_type"]),
          display.pop,
          <CustomerStatusBadge key={`status-${item.id}`} status={pick(item, ["status"])} />,
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "routes") {
        return [
          selectCell,
          pick(item, ["route_id"]),
          pick(item, ["route_name", "name"]),
          display.region,
          display.pop,
          pick(item, ["status"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "regions") {
        const colorText = pick(item, ["region_color"]);
        const colorHex = normalizeHexColor(colorText) || "var(--muted)";
        return [
          selectCell,
          pick(item, ["region_id"]),
          pick(item, ["inventory_region_code"]),
          withArchivedLabel(item, pick(item, ["region_name"])),
          <div key={`region-color-${String(item.id)}`} className="flex items-center justify-center">
            <span
              className="inline-block size-5 rounded border"
              style={{ backgroundColor: colorHex }}
              title={colorText === "-" ? "No color" : colorText}
            />
          </div>,
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "deviceTypes") {
        return [
          selectCell,
          renderDeviceIconCell(pick(item, ["icon_name"])),
          pick(item, ["device_type_key"]),
          withArchivedLabel(item, pick(item, ["device_type_name"])),
          pick(item, ["asset_group"]),
          pick(item, ["topology_role"]),
          pick(item, ["layout_type"]),
          pick(item, ["is_assignable"]),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "topologyRelationRules") {
        return [
          selectCell,
          pick(item, ["source_device_type_key"]),
          pick(item, ["direction"]),
          pick(item, ["allowed_peer_device_type_key"]),
          pick(item, ["connection_role"]),
          pick(item, ["requires_same_pop"]),
          pick(item, ["is_required_on_create"]),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "linkBudgetParameters") {
        return [
          selectCell,
          pick(item, ["parameter_key"]),
          withArchivedLabel(item, pick(item, ["parameter_label"])),
          pick(item, ["parameter_value"]),
          pick(item, ["unit"]),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "popTypes") {
        return [
          selectCell,
          pick(item, ["pop_type_code"]),
          withArchivedLabel(item, pick(item, ["pop_type_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "routeTypes") {
        return [
          selectCell,
          pick(item, ["route_type_code"]),
          withArchivedLabel(item, pick(item, ["route_type_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "cableTypes") {
        return [
          selectCell,
          pick(item, ["cable_type_code"]),
          withArchivedLabel(item, pick(item, ["cable_type_name"])),
          pick(item, ["cable_role"]),
          pick(item, ["core_count"]),
          pick(item, ["attenuation_1310_db_per_km"]),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "coreCapacities") {
        return [
          selectCell,
          pick(item, ["core_capacity_value"]),
          withArchivedLabel(item, pick(item, ["label"])),
          pick(item, ["description"]),
          renderRouteTypeTags(item.allowed_route_type_keys),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "deviceCoreCapacities") {
        return [
          selectCell,
          pick(item, ["core_capacity_value"]),
          withArchivedLabel(item, pick(item, ["label"])),
          pick(item, ["description"]),
          renderDeviceTypeTags(item.allowed_device_type_keys),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "odpTypes") {
        return [
          selectCell,
          pick(item, ["odp_type_code"]),
          withArchivedLabel(item, pick(item, ["odp_type_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "installationTypes") {
        return [
          selectCell,
          pick(item, ["installation_type_code"]),
          withArchivedLabel(item, pick(item, ["installation_type_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "serviceTypes") {
        return [
          selectCell,
          pick(item, ["service_type_code"]),
          withArchivedLabel(item, pick(item, ["service_type_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "tenants") {
        return [
          selectCell,
          pick(item, ["tenant_code"]),
          withArchivedLabel(item, pick(item, ["tenant_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "closureTypes") {
        return [
          selectCell,
          pick(item, ["closure_type_code"]),
          withArchivedLabel(item, pick(item, ["closure_type_name"])),
          pick(item, ["max_core_capacity"]),
          pick(item, ["environment_rating"]),
          pick(item, ["tray_count"]),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "manufacturers") {
        return [
          selectCell,
          pick(item, ["manufacturer_code"]),
          withArchivedLabel(item, pick(item, ["manufacturer_name"])),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "brands") {
        return [
          selectCell,
          pick(item, ["brand_code"]),
          withArchivedLabel(item, pick(item, ["brand_name"])),
          display.manufacturer,
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "assetModels") {
        return [
          selectCell,
          pick(item, ["model_code"]),
          withArchivedLabel(item, pick(item, ["model_name"])),
          display.brand,
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "splitterProfiles") {
        return [
          selectCell,
          withArchivedLabel(item, pick(item, ["ratio_label"])),
          pick(item, ["input_port_count"]),
          pick(item, ["output_port_count"]),
          pick(item, ["expected_loss_db"]),
          renderDeviceTypeTags(item.allowed_device_type_keys),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "provinces") {
        return [
          selectCell,
          withArchivedLabel(item, pick(item, ["province_name"])),
          pick(item, ["is_active"]),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      if (category.resource === "cities") {
        return [
          selectCell,
          pick(item, ["city_code"]),
          withArchivedLabel(item, pick(item, ["city_name"])),
          resolveRelationName(item.province_id, relationMaps.provinces),
          formatDateTime(pick(item, ["updated_at", "created_at"])),
        ];
      }
      return [
        selectCell,
        pick(item, ["project_id"]),
        pick(item, ["project_name", "name"]),
        pick(item, ["status"]),
        display.region,
        display.pop,
        formatDateTime(pick(item, ["updated_at", "created_at"])),
      ];
    });
  }, [category, rows, selectedIds, relationMaps, listDisplayLookups]);

  const selectedRowIndices = useMemo(() => {
    const set = new Set<number>();
    rows.forEach((row, index) => {
      if (selectedIds.has(row.id)) set.add(index);
    });
    return set;
  }, [rows, selectedIds]);
  const selectedRows = useMemo(() => rows.filter((row) => selectedIds.has(row.id)), [rows, selectedIds]);

  function getDetailHref(itemId: string) {
    const base = isMasterCategory ? `/master-data/list` : `/data-management/list`;
    return `${base}/${category?.slug}/${itemId}${queryString ? `?${queryString}` : ""}`;
  }

  function getTraceHref(item: GenericItem) {
    const params = new URLSearchParams();
    params.set("start_device_id", String(item.id));
    const regionId = pick(item, ["region_id"]);
    if (regionId && regionId !== "-") params.set("region_id", regionId);
    return `/data-management/topology?${params.toString()}`;
  }

  function openRename(item: GenericItem) {
    if (!renameConfig) return;
    setRenameTarget(item);
    setRenameValue(String(item[renameConfig.field] || "").trim());
  }

  async function submitRename() {
    if (!renameTarget || !category || !renameConfig) return;
    if (!renameValue.trim()) {
      setError(t("dataList.nameRequired"));
      return;
    }

    setActionLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await apiFetch<{ data?: ApprovalResponse }>(`/${category.resource}/${renameTarget.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          [renameConfig.field]: renameValue.trim(),
        }),
      });
      setRenameTarget(null);
      if (result.data?.approval_request) {
        const requestId = getApprovalRequestId(result.data);
        setSuccess(t("dataList.renameSentApproval", { label: category.label, requestId: requestId ? ` (${requestId})` : "" }));
      } else {
        setRefreshSeed((prev) => prev + 1);
      }
    } catch (err) {
      setError((err as Error).message || t("dataList.renameFailed"));
    } finally {
      setActionLoading(false);
    }
  }

  async function doDelete() {
    if (!deleteTarget || !category) return;
    setActionLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await apiFetch<{ data?: ApprovalResponse }>(`/${category.resource}/${deleteTarget.id}`, {
        method: "DELETE",
        token,
      });
      setDeleteTarget(null);
      if (result.data?.approval_request) {
        const requestId = getApprovalRequestId(result.data);
        const actionLabel = isSoftDeleteResource ? t("dataList.actionArchive") : t("dataList.actionDelete");
        setSuccess(t("dataList.deleteSentApproval", { label: category.label, action: actionLabel, requestId: requestId ? ` (${requestId})` : "" }));
      } else {
        setRefreshSeed((prev) => prev + 1);
      }
    } catch (err) {
      setError((err as Error).message || t("dataList.deleteFailed"));
    } finally {
      setActionLoading(false);
    }
  }

  async function forceDelete() {
    forceDeleteRef.current = true;
    setUsageCheck(null);
    await doDelete();
  }

  async function submitDelete() {
    if (!deleteTarget || !category) return;

    if (category.group === "master" && !forceDeleteRef.current) {
      setUsageLoading(true);
      try {
        const res = await apiFetch<{
          data?: {
            total: number;
            by_type: Record<string, { count: number; sample: Array<{ id: string; label: string }> }>;
          }
        }>(`/${category.resource}/${deleteTarget.id}/usage-check`, { token });
        if (res.data?.total && res.data.total > 0) {
          setUsageCheck(res.data);
          return;
        }
      } catch {
        // ignore
      } finally {
        setUsageLoading(false);
      }
    }
    forceDeleteRef.current = false;
    setUsageCheck(null);
    await doDelete();
  }

  function openQuickEdit(item: GenericItem) {
    if (!category) return;
    setQuickEditTarget(item);
    setQuickEditError("");
    setQuickEditForm(buildEditFormFromItem(category.resource, item));
  }

  async function submitQuickEdit() {
    if (!category || !quickEditTarget) return;
    setQuickEditError("");

    const payload = buildCreatePayload(category.resource, quickEditForm);
    if (!payload) {
      setQuickEditError(t("dataList.requiredFieldsIncomplete"));
      return;
    }

    setActionLoading(true);
    setSuccess("");
    try {
      const result = await apiFetch<{ data?: ApprovalResponse }>(`/${category.resource}/${quickEditTarget.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify(payload),
      });
      setQuickEditTarget(null);
      if (result.data?.approval_request) {
        const requestId = getApprovalRequestId(result.data);
        setSuccess(t("dataList.updateSentApproval", { label: category.label, requestId: requestId ? ` (${requestId})` : "" }));
      } else {
        setRefreshSeed((prev) => prev + 1);
      }
    } catch (err) {
      setQuickEditError((err as Error).message || t("dataList.updateFailed"));
    } finally {
      setActionLoading(false);
    }
  }

  function requestBulkAction(action: BulkActionType) {
    if (!category || selectedIds.size === 0) return;
    if ((action === "activate" || action === "deactivate") && !supportsIsActiveResource(category.resource)) return;
    if (action === "restore" && !isSoftDeleteResource) return;
    setBulkActionRequest({ action, count: selectedIds.size });
  }

  async function runBulkActionConfirmed() {
    if (!category || !bulkActionRequest) return;
    const action = bulkActionRequest.action;
    const idsToProcess = Array.from(selectedIds);
    if (!idsToProcess.length) {
      setBulkActionRequest(null);
      return;
    }

    setActionLoading(true);
    setError("");
    try {
      const CHUNK_SIZE = 20;
      for (let i = 0; i < idsToProcess.length; i += CHUNK_SIZE) {
        const chunk = idsToProcess.slice(i, i + CHUNK_SIZE);
        await Promise.all(
          chunk.map((id) => {
            if (action === "delete") {
              return apiFetch(`/${category.resource}/${id}`, {
                method: "DELETE",
                token,
              });
            }
            if (action === "restore") {
              return apiFetch(`/${category.resource}/${id}/restore`, {
                method: "POST",
                token,
              });
            }
            return apiFetch(`/${category.resource}/${id}`, {
              method: "PATCH",
              token,
              body: JSON.stringify({
                is_active: action === "activate",
              }),
            });
          }),
        );
      }
      setSelectedIds(new Set());
      setBulkActionRequest(null);
      setRefreshSeed((prev) => prev + 1);
    } catch (err) {
      setError((err as Error).message || t("dataList.bulkActionFailed"));
    } finally {
      setActionLoading(false);
    }
  }

  async function buildCustomerPatchCordBulkPdf(rows: GenericItem[]) {
    const qrLabelSetting = await loadQrLabelSettings(token).catch(() => null);
    const variant = (qrLabelSetting?.customer_patch_cord_style === "qr" ? "qr" : "plain") as "plain" | "qr";

    const patchCordItems = await Promise.all(
      rows.map(async (row) => {
        const customerId = row.id;
        // Never print a placeholder CID on a physical label; skip rows without one.
        const rawCid = pick(row, ["customer_number", "customer_code"]);
        if (rawCid === "-") return null;
        const cleanCid = rawCid.replace(/^CID:\s*/i, "").trim().toUpperCase();
        const popId = pick(row, ["pop_id"]);
        const regionId = pick(row, ["region_id"]);
        const popName =
          (popId && popId !== "-" ? listDisplayLookups.pops?.[popId] : null) ||
          pick(row, ["pop_name"]) ||
          (regionId && regionId !== "-" ? listDisplayLookups.regions?.[regionId] : null) ||
          pick(row, ["region_name"]) ||
          "POP";
        const customerName = pick(row, ["customer_name", "name"]) || undefined;

        let qrDataUrl: string | undefined;
        if (variant === "qr") {
          const href = buildCustomerQrHref({ appBaseUrl: APP_BASE_URL, customerId });
          qrDataUrl = await QRCode.toDataURL(href, {
            margin: 0,
            width: 140,
            errorCorrectionLevel: "M",
            color: { dark: "#020617", light: "#FFFFFF" },
          }).catch(() => undefined);
        }

        return {
          popName: popName.trim().toUpperCase(),
          customerCode: cleanCid,
          customerId,
          customerName,
          variant,
          qrDataUrl,
        };
      })
    );

    const printableItems = patchCordItems.filter((item) => item !== null) as PatchCordLabelPayload[];
    if (!printableItems.length) {
      setError(t("dataList.customerLabelNoCid"));
      return 0;
    }
    if (printableItems.length < patchCordItems.length) {
      setSuccess(t("dataList.customerLabelSkipped", { count: patchCordItems.length - printableItems.length }));
    }

    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    await drawPatchCordLabelPdf(doc, printableItems);
    doc.save(`customer-patch-cord-labels-${new Date().toISOString().slice(0, 10)}.pdf`);
    return printableItems.length;
  }

  async function handleDownloadCustomerLabelSingle(row: GenericItem) {
    try {
      const qrLabelSetting = await loadQrLabelSettings(token).catch(() => null);
      const variant = (qrLabelSetting?.customer_patch_cord_style === "qr" ? "qr" : "plain") as "plain" | "qr";
      const customerId = row.id;
      // Never print a placeholder CID on a physical label.
      const rawCid = pick(row, ["customer_number", "customer_code"]);
      if (rawCid === "-") {
        setError(t("dataList.customerLabelNoCid"));
        return;
      }
      const cleanCid = rawCid.replace(/^CID:\s*/i, "").trim().toUpperCase();
      const popId = pick(row, ["pop_id"]);
      const regionId = pick(row, ["region_id"]);
      const popName =
        (popId && popId !== "-" ? listDisplayLookups.pops?.[popId] : null) ||
        pick(row, ["pop_name"]) ||
        (regionId && regionId !== "-" ? listDisplayLookups.regions?.[regionId] : null) ||
        pick(row, ["region_name"]) ||
        "POP";
      const customerName = pick(row, ["customer_name", "name"]) || undefined;

      let qrDataUrl: string | undefined;
      if (variant === "qr") {
        const href = buildCustomerQrHref({ appBaseUrl: APP_BASE_URL, customerId });
        qrDataUrl = await QRCode.toDataURL(href, {
          margin: 0,
          width: 140,
          errorCorrectionLevel: "M",
          color: { dark: "#020617", light: "#FFFFFF" },
        }).catch(() => undefined);
      }

      const payload: PatchCordLabelPayload = {
        popName: popName.trim().toUpperCase(),
        customerCode: cleanCid,
        customerId,
        customerName,
        variant,
        qrDataUrl,
      };

      const dataUrl = await buildPatchCordLabelPngDataUrl(payload);
      const link = document.createElement("a");
      link.href = dataUrl;
      const cidSlug = cleanCid.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
      link.download = `label-patchcord-${cidSlug}-${variant}.png`;
      link.click();
      setSuccess(t("dataList.customerPatchCordDownloaded", { cid: cleanCid }));
    } catch (err) {
      setError((err as Error).message || t("dataList.customerLabelDownloadFailed"));
    }
  }

  async function buildQrPdf(rows: GenericItem[]) {
    if (!category) return 0;
    if (category.resource === "customers") {
      return buildCustomerPatchCordBulkPdf(rows);
    }
    if (category.resource !== "devices") return 0;
    const [logoDataUrl, qrLabelSetting] = await Promise.all([
      loadQrLabelLogoDataUrl(token).catch(() => ""),
      loadQrLabelSettings(token).catch(() => null),
    ]);
    const qrRows = await Promise.all(
      rows.map(async (row) => {
        const display = buildDeviceListDisplay(row, listDisplayLookups);
        const deviceId = pick(row, ["id"]);
        const popOrRegion =
          display.pop && display.pop !== "-" && display.pop !== "Data tidak tersedia" && display.pop !== t("audit.dataUnavailable")
            ? display.pop
            : display.region && display.region !== "Data tidak tersedia" && display.region !== t("audit.dataUnavailable")
              ? display.region
              : "-";
        return {
          deviceName: pick(row, ["device_name", "name"]),
          deviceCode: pick(row, ["device_id", "id"]),
          deviceType: pick(row, ["device_type_key"]),
          popName: formatQrPopLabel(popOrRegion, pick(row, ["pop_code", "region_code", "pop_id"])),
          projectName: display.project,
          tenantName: display.tenant,
          qrDataUrl: await QRCode.toDataURL(
            buildDeviceQrHref({
              appBaseUrl: APP_BASE_URL,
              categorySlug: category.slug,
              deviceId,
              deviceTypeKey: pick(row, ["device_type_key"]),
            }),
            {
              width: 360,
              margin: 2,
              errorCorrectionLevel: "H",
            },
          ),
          logoDataUrl,
          footerText: qrLabelSetting?.footer_text || undefined,
          validationDate: pick(row, ["validation_date", "last_validation_at"]) || null,
          templateStyle: qrLabelSetting?.device_template_style || "default",
        };
      }),
    );
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    await drawQrLabelPdf(doc, qrRows);
    doc.save(`${sanitizeFileName(category.slug)}-qr-labels-${new Date().toISOString().slice(0, 10)}.pdf`);
    return qrRows.length;
  }

  function handleBulkDownloadQr() {
    if (!category || (category.resource !== "devices" && category.resource !== "customers")) return;
    if (selectedIds.size === 0) {
      setError(t("dataList.selectAtLeastOneDeviceQr"));
      return;
    }
    setDownloadQrRequest({ type: "selected", count: selectedIds.size });
  }

  function handleDownloadFilteredQr() {
    if (!category || (category.resource !== "devices" && category.resource !== "customers")) return;
    if (!idsFilter.length) {
      setError(t("dataList.noItemsForQrFilter"));
      return;
    }
    setDownloadQrRequest({ type: "filtered", count: idsFilter.length });
  }

  async function executeDownloadQrConfirmed() {
    if (!downloadQrRequest || !category || (category.resource !== "devices" && category.resource !== "customers")) return;
    const request = downloadQrRequest;
    setDownloadQrRequest(null);
    setDownloadingQr(true);
    setError("");
    setSuccess("");
    try {
      let count = 0;
      if (request.type === "selected") {
        if (selectedIds.size === selectedRows.length) {
          count = await buildQrPdf(selectedRows);
        } else {
          const allSelectedArr = Array.from(selectedIds);
          const ID_CHUNK = 250;
          const chunkPromises = [];
          for (let i = 0; i < allSelectedArr.length; i += ID_CHUNK) {
            const chunkIds = allSelectedArr.slice(i, i + ID_CHUNK);
            const path = buildCategoryApiPath(category, {
              page: 1,
              limit: chunkIds.length,
              ids: chunkIds,
            });
            chunkPromises.push(apiFetch<PaginatedResponse<GenericItem>>(path, { token }));
          }
          const chunkResults = await Promise.all(chunkPromises);
          const allFetchedDevices = chunkResults.flatMap((res) => res.data || []);
          count = await buildQrPdf(allFetchedDevices.length ? allFetchedDevices : selectedRows);
        }
      } else {
        const path = buildCategoryApiPath(category, {
          page: 1,
          limit: 500,
          regionScopeId: effectiveRegionScopeId,
          popId: supportsPopFilter && popQueryParam !== "__all" && popQueryParam !== "__null__" ? popQueryParam : undefined,
          projectId: supportsProjectFilter && projectQueryParam !== "__all" ? projectQueryParam : undefined,
          ids: idsFilter,
        });
        const result = await apiFetch<PaginatedResponse<GenericItem>>(path, { token });
        const rows = result.data || [];
        if (!rows.length) {
          setError(t("dataList.noDevicesForQrFilter"));
          return;
        }
        count = await buildQrPdf(rows);
      }
      setSuccess(t("dataList.qrPdfGenerated", { count: String(count) }));
    } catch (err) {
      setError((err as Error).message || t("dataList.bulkQrDownloadFailed"));
    } finally {
      setDownloadingQr(false);
    }
  }

  async function submitRestore(item: GenericItem) {
    if (!category || !isSoftDeleteResource) return;
    setActionLoading(true);
    setError("");
    try {
      await apiFetch(`/${category.resource}/${item.id}/restore`, {
        method: "POST",
        token,
      });
      setRefreshSeed((prev) => prev + 1);
    } catch (err) {
      setError((err as Error).message || t("dataList.restoreFailed"));
    } finally {
      setActionLoading(false);
    }
  }

  async function submitCreate() {
    if (!category || !canCreateMaster) return;
    setCreateError("");

    const payload = buildCreatePayload(category.resource, createForm);
    if (!payload) {
      setCreateError(t("dataList.requiredFieldsIncomplete"));
      return;
    }

    setActionLoading(true);
    try {
      await apiFetch(`/${category.resource}`, {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      });
      setCreateOpen(false);
      setRefreshSeed((prev) => prev + 1);
    } catch (err) {
      setCreateError((err as Error).message || t("dataList.createFailed"));
    } finally {
      setActionLoading(false);
    }
  }

  async function submitOssSync() {
    setOssSyncing(true);
    setError("");
    try {
      const result = await apiFetch<{
        created?: number;
        updated?: number;
        reconciled_removed?: number;
        ports_freed?: number;
        unresolved_regions?: string[];
        truncated?: boolean;
      }>("/sync/oss-customers", {
        method: "POST",
        token,
        body: JSON.stringify({ apply: true }),
      });
      const unresolved = result.unresolved_regions?.length
        ? t("dataList.ossSyncUnresolved", { regions: result.unresolved_regions.join(", ") })
        : "";
      setSuccess(
        t("dataList.ossSyncDone", {
          created: String(result.created ?? 0),
          updated: String(result.updated ?? 0),
          removed: String(result.reconciled_removed ?? 0),
        }) + unresolved,
      );
      setRefreshSeed((prev) => prev + 1);
    } catch (err) {
      setError((err as Error).message || t("dataList.ossSyncFailed"));
    } finally {
      setOssSyncing(false);
    }
  }

  if (!category) {
    return (
      <ScrollArea className="scroll-area-block h-full min-h-0 w-full">
        <div className="space-y-3 pr-3">
          <p className="text-sm text-destructive">{t("dataList.categoryNotFound")}</p>
          <Button asChild variant="outline">
            <Link href="/data-management">
              <ArrowLeft className="mr-2 size-4" />
              {t("dataList.backToDataManagement")}
            </Link>
          </Button>
        </div>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="scroll-area-block h-full min-h-0 w-full">
      <div className="space-y-4 pr-3">
        <DataListHeader
          label={category.label}
          description={category.description}
          isRegionScoped={Boolean(effectiveRegionScopeId)}
          canCreateMaster={canCreateMaster}
          createDisabled={category?.resource === "customers"}
          isMasterCategory={isMasterCategory}
          onSync={category?.resource === "customers" && me.role === "admin" ? () => void submitOssSync() : undefined}
          createDisabledReason={category?.resource === "customers" ? t("addMenu.customerSyncedFromOss") : undefined}
          syncLoading={ossSyncing}
          filterVisible={isFilterVisible}
          activeFilterCount={activeFilterCount}
          onToggleFilter={toggleFilterVisibility}
          onCreate={() => {
            if (category?.supportsBulkImport) {
              const entityType = slugToEntityType(category.slug);
              if (entityType) {
                setCreateModeDialogOpen(entityType);
              } else {
                setCreateOpen(true);
              }
            } else {
              setCreateOpen(true);
            }
          }}
        >
          <DataListFilterBar
            filterGridClass={filterGridClass}
            categoryResource={category.resource}
            searchInput={searchInput}
            provinceFilter={provinceFilter}
            provinceOptions={Object.entries(relationMaps.provinces)
              .sort((a, b) => a[1].localeCompare(b[1], "id"))
              .map(([id, name]) => ({ id, label: name }))}
            directionFilter={directionFilter}
            validationStatusFilter={validationStatusFilter}
            supportsValidationFilter={category.resource === "devices"}
            supportsPopFilter={supportsPopFilter}
            popFilterValue={popQueryParam}
            popFilterLoading={popFilterLoading}
            popFilterOptions={popFilterOptions}
            supportsProjectFilter={supportsProjectFilter}
            projectFilterValue={projectQueryParam}
            projectFilterLoading={projectFilterLoading}
            projectFilterOptions={projectFilterOptions}
            hasRegionScope={Boolean(effectiveRegionScopeId)}
            isSoftDeleteResource={isSoftDeleteResource}
            archiveView={archiveView}
            limit={limit}
            statusFilter={statusFilter}
            statusOptions={[
              { id: "active", label: t("common.status.active") },
              { id: "prospect", label: t("common.status.prospect") },
              { id: "freeze", label: t("common.status.freeze") },
              { id: "inactive", label: t("common.status.inactive") },
              { id: "terminated", label: t("common.status.terminated") },
            ]}
            serviceTypeFilter={serviceTypeFilter}
            serviceTypeOptions={serviceTypeOptions}
            onSearchInputChange={setSearchInput}
            onProvinceFilterChange={(value) => {
              setProvinceFilter(value);
              setPage(1);
              setSearch("");
              setSearchInput("");
            }}
            onDirectionFilterChange={(value) => {
              setDirectionFilter(value);
              setPage(1);
              setSearch("");
              setSearchInput("");
            }}
            onValidationStatusFilterChange={(value) => {
              setValidationStatusFilter(value);
              setPage(1);
            }}
            onStatusFilterChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
            onServiceTypeFilterChange={(value) => {
              setServiceTypeFilter(value);
              setPage(1);
            }}
            onPopFilterChange={applyPopFilter}
            onProjectFilterChange={applyProjectFilter}
            onArchiveViewChange={(value) => {
              setArchiveView(value);
              setSelectedIds(new Set());
              setPage(1);
            }}
            onLimitChange={(value) => {
              setPage(1);
              setLimit(value);
            }}
            onResetFilters={resetListFilters}
          />
        </DataListHeader>

        {isDeviceCategory ? (
          <OdpListSummaryStrip
            summary={odpSummary?.odp ?? null}
            popCount={odpSummary?.pops?.length}
            loading={odpSummaryLoading}
            deviceTypeKey={category.deviceTypeKey}
            categoryLabel={category.label}
          />
        ) : category?.resource === "pops" ? (
          <PopListSummaryStrip
            total={total}
            activeCount={rows.filter((r) => !isArchived(r) && String(r.is_active ?? "true") !== "false").length}
            archivedCount={rows.filter((r) => isArchived(r) || String(r.is_active ?? "true") === "false").length}
            customerCount={popCustomerTotal}
            loading={loading}
          />
        ) : category?.resource === "customers" ? (
          <CustomerListSummaryStrip counts={customerStatusCounts} loading={customerStatusLoading} />
        ) : (
          <DataListKpiStrip
            total={total}
            categoryLabel={category.label}
            selectedCount={selectedIds.size}
            supportsPopFilter={supportsPopFilter}
            isPopFilterActive={popQueryParam !== "__all"}
            selectedPopLabel={selectedPopLabel}
            isMasterCategory={isMasterCategory}
            activeCount={isMasterCategory ? rows.filter((r) => !isArchived(r) && String(r.is_active ?? "true") !== "false").length : undefined}
            archivedCount={isMasterCategory ? rows.filter((r) => isArchived(r) || String(r.is_active ?? "true") === "false").length : undefined}
            customerCount={undefined}
          />
        )}

        {isDeviceCategory ? (
          <OdpPopDistributionPanel
            pops={odpSummary?.pops ?? []}
            activePopId={popQueryParam === "__null__" ? "__unassigned__" : (popQueryParam !== "__all" ? popQueryParam : null)}
            totalOdpCount={odpSummary?.odp?.total ?? 0}
            deviceLabel={category.label}
            deviceTypeKey={category.deviceTypeKey}
            onPopSelect={(popId) => {
              if (popId === null) {
                if (popQueryParam === "__null__") {
                  applyPopFilter("__all");
                } else {
                  applyPopFilter("__null__");
                }
              } else if (popQueryParam === popId) {
                applyPopFilter("__all");
              } else {
                applyPopFilter(popId);
              }
            }}
            loading={odpSummaryLoading}
            error={odpSummaryError}
            onRetry={() => setRefreshSeed((prev) => prev + 1)}
          />
        ) : null}

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {t("dataList.cardDesc", { total: total.toLocaleString(locale === "en" ? "en-US" : "id-ID") })}
              {supportsPopFilter && popQueryParam !== "__all" && selectedPopLabel ? t("dataList.popFilterLabel", { label: selectedPopLabel }) : ""}
            </p>
          </div>

            <DataBulkActions
              selectedCount={selectedIds.size}
              totalCount={total}
              currentPageCount={rows.length}
              allCurrentPageSelected={allCurrentRowsSelected}
              allDatasetSelected={allDatasetSelected}
              isSelectingAllDataset={isSelectingAllDataset}
              onSelectCurrentPage={handleToggleSelectCurrentPage}
              onSelectAllDataset={handleSelectAllDataset}
              selectedDownloadCount={selectedIds.size}
              supportsQrBulkDownload={supportsQrBulkDownload}
              downloadingQr={downloadingQr}
              actionLoading={actionLoading}
              canWrite={canWrite}
              canRestoreSelected={isSoftDeleteResource && rows.some((row) => selectedIds.has(row.id) && isArchived(row))}
              canBulkToggleStatus={canBulkToggleStatus}
              isSoftDeleteResource={isSoftDeleteResource}
              onDownloadQr={() => void handleBulkDownloadQr()}
              onRestore={() => requestBulkAction("restore")}
              onActivate={() => requestBulkAction("activate")}
              onDeactivate={() => requestBulkAction("deactivate")}
              onDelete={() => requestBulkAction("delete")}
              onClearSelection={() => setSelectedIds(new Set())}
              onFilterBySelection={applySelectionFilter}
            />

            {success ? (
              <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-2 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span>{success}</span>
                <button
                  type="button"
                  onClick={() => setSuccess("")}
                  aria-label={t("dataList.closeNotification")}
                  className="shrink-0 rounded p-0.5 text-emerald-600 transition-colors hover:bg-emerald-100 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 dark:text-emerald-400 dark:hover:bg-emerald-900/40 dark:hover:text-emerald-100"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : null}
            {supportsPopFilter && popQueryParam !== "__all" && selectedPopLabel ? (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-xs font-medium border-border/60 bg-background/50">
                  POP: {selectedPopLabel}
                </Badge>
              </div>
            ) : null}
            {supportsProjectFilter && projectQueryParam !== "__all" && selectedProjectLabel ? (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-xs font-medium border-border/60 bg-background/50">
                  Project: {selectedProjectLabel}
                </Badge>
              </div>
            ) : null}
            {idsFilter.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-xs font-medium border-border/60 bg-background/50">
                  Filter: {idsFilter.length} item
                </Badge>
                {supportsQrBulkDownload ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDownloadFilteredQr()}
                    disabled={downloadingQr}
                    className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                  >
                    <Download className="mr-1.5 size-3.5" />
                    {downloadingQr ? "QR..." : `QR (${idsFilter.length})`}
                  </Button>
                ) : null}
                <Button type="button" variant="ghost" size="sm" onClick={clearSelectionFilter} className="rounded-full text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">
                  Clear
                </Button>
              </div>
            ) : null}

            {loading ? (
              <DataTableSkeleton
                columnCount={Math.max(4, headers.length - 1)}
                rowCount={8}
                showCheckbox={true}
                showMobileCards={true}
                ariaLabel={t("dataList.loadingAria")}
              />
            ) : error ? (
              <DataEmptyState
                title={t("dataList.errorTitle")}
                description={error}
                variant="error"
                actionLabel={t("dataList.retry")}
                onAction={() => setRefreshSeed((prev) => prev + 1)}
              />
            ) : rows.length === 0 ? (
              activeFilterCount > 0 ? (
                <DataEmptyState
                  title={t("dataList.emptyTitle")}
                  description={
                    supportsPopFilter && popQueryParam !== "__all" && selectedPopLabel
                      ? t("dataList.emptyPop", { label: category.label, pop: selectedPopLabel })
                      : supportsProjectFilter && projectQueryParam !== "__all" && selectedProjectLabel
                        ? t("dataList.emptyProject", { label: category.label, project: selectedProjectLabel })
                        : t("dataList.emptyFilter")
                  }
                  actionLabel={t("dataList.resetFilter")}
                  onAction={resetListFilters}
                />
              ) : (
                <DataEmptyState
                  title={t("dataList.emptyTitle")}
                  description={
                    category.resource === "customers"
                      ? t("dataList.emptyCustomer")
                      : t("dataList.emptyNoRecords", { label: category.label })
                  }
                  actionLabel={t("dataList.reload")}
                  onAction={() => setRefreshSeed((prev) => prev + 1)}
                />
              )
            ) : (
              <>
                <DataMobileList
                  rows={rows}
                  showValidationBadge={category?.resource === "devices"}
                  supportsPopFilter={supportsPopFilter}
                  canTraceTopology={isDeviceCategory && canTraceTopology}
                  selectedIds={selectedIds}
                  getPrimaryName={(row) => buildDeviceListDisplay(row, listDisplayLookups).primaryName}
                  getPrimaryCode={(row) => buildDeviceListDisplay(row, listDisplayLookups).primaryCode}
                  getStatus={(row) => pick(row, ["status", "status_pop", "is_active"])}
                  getUpdatedAt={(row) => formatDateTime(pick(row, ["updated_at", "created_at"]))}
                  getPopLabel={(row) => buildDeviceListDisplay(row, listDisplayLookups).pop}
                  getValidationBadge={(row) => {
                    const validation = mapValidationStatus(getDeviceDisplayValidationStatus(row));
                    return {
                      label: validation.label,
                      className: validation.className,
                      title: getDeviceValidationTitle(row, validation.label),
                    };
                  }}
                  onOpenDetail={(row) => router.push(getDetailHref(row.id))}
                  onOpenTrace={(row) => router.push(getTraceHref(row))}
                  onToggleSelection={(row) => {
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(row.id)) next.delete(row.id);
                      else next.add(row.id);
                      return next;
                    });
                  }}
                />
                <DataTableView
                  headers={headers}
                  rows={tableRows}
                  tableLabel={t("dataList.tableColumnsLabel", { label: category.label })}
                  enableColumnVisibility
                  defaultColumnVisibility={defaultColumnVisibility}
                  selectedRowIndices={selectedRowIndices}
                  hiddenOnMobile={true}
                  onRowClick={(rowIndex) => {
                    const row = rows[rowIndex];
                    if (!row) return;
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(row.id)) next.delete(row.id);
                      else next.add(row.id);
                      return next;
                    });
                  }}
                  onRowDoubleClick={(rowIndex) => {
                    const row = rows[rowIndex];
                    if (!row) return;
                    if (isMasterCategory && canWrite) {
                      openQuickEdit(row);
                      return;
                    }
                    router.push(getDetailHref(row.id));
                  }}
                  rowContextMenu={(rowIndex) => {
                    const rowItem = rows[rowIndex];
                    if (!rowItem) return null;
                    return (
                      <>
                        <ContextMenuLabel>{t("dataList.ctxActionsLabel", { label: category.label })}</ContextMenuLabel>
                        <ContextMenuItem onSelect={() => router.push(getDetailHref(rowItem.id))}>
                          <Eye className="mr-1 size-4" />
                          {t("dataList.ctxDetail")}
                        </ContextMenuItem>
                        {category.resource === "customers" ? (
                          <ContextMenuItem onSelect={() => void handleDownloadCustomerLabelSingle(rowItem)}>
                            <Download className="mr-1 size-4" />
                            {t("dataList.ctxDownloadPatchCord")}
                          </ContextMenuItem>
                        ) : null}
                        {category.resource === "devices" && canTraceTopology ? (
                          <>
                            <ContextMenuItem onSelect={() => router.push(getTraceHref(rowItem))}>
                              <Waypoints className="mr-1 size-4" />
                              {t("dataList.ctxTraceDevice")}
                            </ContextMenuItem>
                          </>
                        ) : null}
                        {canWrite && renameConfig ? (
                          <ContextMenuItem onSelect={() => openRename(rowItem)}>
                            <Pencil className="mr-1 size-4" />
                            {t("dataList.ctxRename")}
                          </ContextMenuItem>
                        ) : null}
                        {canWrite && isMasterCategory ? (
                          <ContextMenuItem onSelect={() => openQuickEdit(rowItem)}>
                            <Pencil className="mr-1 size-4" />
                            {t("dataList.ctxQuickEdit")}
                          </ContextMenuItem>
                        ) : null}
                        {canWrite && isSoftDeleteResource && isArchived(rowItem) ? (
                          <ContextMenuItem onSelect={() => void submitRestore(rowItem)}>
                            <RotateCcw className="mr-1 size-4" />
                            {t("dataList.ctxRestore")}
                          </ContextMenuItem>
                        ) : null}
                        {canWrite ? (
                          <>
                            <ContextMenuSeparator />
                            {!isSoftDeleteResource || !isArchived(rowItem) ? (
                              <ContextMenuItem variant="destructive" onSelect={() => setDeleteTarget(rowItem)}>
                                <Trash2 className="mr-1 size-4" />
                                {isSoftDeleteResource ? t("dataList.actionArchive") : t("dataList.actionDelete")}
                              </ContextMenuItem>
                            ) : null}
                          </>
                        ) : null}
                      </>
                    );
                  }}
                />
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-3">
              <span className="text-xs text-muted-foreground">
                {t("dataList.showingEntries", {
                  start: String((page - 1) * limit + 1),
                  end: String(Math.min(page * limit, total)),
                  total: total.toLocaleString(locale === "en" ? "en-US" : "id-ID"),
                })}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => navigateToPage(page - 1)}
                  className="rounded-full border-border/60 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                >
                  {t("dataList.prev")}
                </Button>
                <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-1 font-mono text-sm tabular-nums">
                  {page} / {Math.max(1, Math.ceil(total / limit))}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading || page * limit >= total}
                  onClick={() => navigateToPage(page + 1)}
                  className="rounded-full border-border/60 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
                >
                  {t("dataList.next")}
                </Button>
              </div>
            </div>
        </div>
      </div>

      <MasterDataRenameDialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        categoryLabel={category.label}
        label={renameConfig?.label || t("dataList.newName")}
        value={renameValue}
        onValueChange={setRenameValue}
        actionLoading={actionLoading}
        onConfirm={() => void submitRename()}
      />

      <MasterDataUsageCheckDialog
        usageCheck={usageCheck}
        onForceDelete={() => void forceDelete()}
        onClose={() => setUsageCheck(null)}
      />

      <MasterDataDeleteConfirmDialog
        deleteTarget={deleteTarget}
        isSoftDeleteResource={isSoftDeleteResource}
        categoryLabel={category.label}
        actionLoading={actionLoading}
        usageLoading={usageLoading}
        usageCheck={usageCheck}
        onSubmitDelete={() => void submitDelete()}
        onClose={() => setDeleteTarget(null)}
        onForceDelete={() => void forceDelete()}
      />

      <AlertDialog open={Boolean(downloadQrRequest)} onOpenChange={(open) => !open && setDownloadQrRequest(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("dataList.qrPdfDialogTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {downloadQrRequest?.type === "selected"
                ? t("dataList.qrPdfDialogSelectedDesc", { count: String(downloadQrRequest.count) })
                : t("dataList.qrPdfDialogFilteredDesc", { count: String(downloadQrRequest?.count || 0) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={downloadingQr}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction disabled={downloadingQr} onClick={() => void executeDownloadQrConfirmed()}>
              {downloadingQr ? t("dataList.generatingPdf") : t("dataList.downloadPdf")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(bulkActionRequest)} onOpenChange={(open) => !open && setBulkActionRequest(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkActionRequest?.action === "delete"
                ? t("dataList.bulkDeleteTitle", { action: isSoftDeleteResource ? t("dataList.actionArchive") : t("dataList.actionDelete") })
                : bulkActionRequest?.action === "restore"
                  ? t("dataList.bulkRestoreTitle")
                  : t("dataList.bulkStatusTitle", { action: bulkActionRequest?.action === "activate" ? t("dataList.actionActivate") : t("dataList.actionDeactivate") })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {bulkActionRequest?.action === "delete"
                ? t("dataList.bulkDeleteDesc", {
                    notice: isSoftDeleteResource ? t("dataList.archiveNoticeArchive") : t("dataList.archiveNoticeDelete"),
                    count: String(bulkActionRequest?.count || 0),
                  })
                : bulkActionRequest?.action === "restore"
                  ? t("dataList.bulkRestoreDesc", { count: String(bulkActionRequest?.count || 0) })
                  : t("dataList.bulkStatusDesc", { count: String(bulkActionRequest?.count || 0) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction disabled={actionLoading} onClick={() => void runBulkActionConfirmed()}>
              {actionLoading ? t("dataList.processing") : t("dataList.continue")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <MasterDataQuickEditSheet
        open={Boolean(quickEditTarget)}
        onOpenChange={(open) => !open && setQuickEditTarget(null)}
        categoryLabel={category.label}
        formContent={renderMasterForm(category.resource, quickEditForm, setQuickEditForm, lookupOptions, fieldErrors, setFieldError, clearFieldError, handleFieldBlur, true, rows, quickEditTarget?.id, t)}
        showStatus={supportsIsActiveResource(category.resource) && category.resource !== "splitterProfiles"}
        statusValue={quickEditForm.is_active || "true"}
        onStatusChange={(value) => setQuickEditForm((prev) => ({ ...prev, is_active: value }))}
        error={quickEditError}
        actionLoading={actionLoading}
        hasFieldErrors={Object.keys(fieldErrors).length > 0}
        onSave={() => void submitQuickEdit()}
      />

      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{t("dataList.createTitle", { label: category.label })}</SheetTitle>
            <SheetDescription>{t("dataList.createDesc")}</SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 px-4">
            {renderMasterForm(category.resource, createForm, setCreateForm, lookupOptions, fieldErrors, setFieldError, clearFieldError, handleFieldBlur, false, rows, undefined, t)}
            {createError ? <p className="text-sm text-destructive">{createError}</p> : null}
          </div>
          <SheetFooter className="mt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={actionLoading || Object.keys(fieldErrors).length > 0}>
              {t("common.cancel")}
            </Button>
            <Button type="button" onClick={() => void submitCreate()} disabled={actionLoading || Object.keys(fieldErrors).length > 0}>
              {actionLoading ? t("dataList.saving") : t("common.save")}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {createModeDialogOpen && (
        <CreateModeDialog
          open={Boolean(createModeDialogOpen)}
          onOpenChange={(open) => {
            if (!open) setCreateModeDialogOpen(null);
          }}
          onSingleMode={() => setCreateOpen(true)}
          entityType={createModeDialogOpen}
        />
      )}
    </ScrollArea>
  );
}

function slugToEntityType(slug: string): CreateModeDialogEntityType | null {
  const s = slug.toLowerCase();
  if (s === "odp") return "ODP";
  if (s === "odc") return "ODC";
  if (s === "olt") return "OLT";
  if (s === "otb") return "OTB";
  if (s === "pop") return "POP";
  if (s === "customer") return "Customer";
  return null;
}

function toneClassNameForStatus(status: string) {
  const normalized = status.trim().toLowerCase();
  if (normalized === "active") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  if (normalized === "maintenance" || normalized === "installed") return "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400";
  if (normalized === "inactive" || normalized === "retired") return "text-muted-foreground border-border/60";
  if (normalized === "prospect") return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
  return "text-muted-foreground border-border/60";
}

function CustomerStatusBadge({ status }: { status: string }) {
  const { t } = useTranslate();
  const normalized = status.trim().toLowerCase();
  const labelKey: Record<string, MessageKey> = {
    prospect: "common.status.prospect",
    active: "common.status.active",
    freeze: "common.status.freeze",
    inactive: "common.status.inactive",
    terminated: "common.status.terminated",
  };
  const toneClass =
    normalized === "active"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      : normalized === "prospect"
        ? "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400"
        : normalized === "freeze"
          ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
          : normalized === "terminated"
            ? "border-destructive/30 bg-destructive/10 text-destructive"
            : "text-muted-foreground";
  return (
    <Badge variant="outline" className={`text-xs font-medium ${toneClass}`}>
      {labelKey[normalized] ? t(labelKey[normalized]) : status || "-"}
    </Badge>
  );
}

function withArchivedLabel(item: Record<string, unknown>, text: string) {
  if (!isArchived(item)) return text;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span>{text}</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <AlertTriangle className="size-3.5 text-red-500" />
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">Archived</TooltipContent>
      </Tooltip>
    </span>
  );
}

function getDeviceDisplayValidationStatus(item: GenericItem) {
  const requestStatus = pick(item, ["latest_validation_request_status"]);
  if (requestStatus !== "-") return requestStatus;

  const status = pick(item, ["validation_status"]).trim().toLowerCase();
  const hasFinalValidationDate = pick(item, ["validation_date"]) !== "-" || pick(item, ["last_validation_at"]) !== "-";
  if (["valid", "validated", "verified", "ok"].includes(status) && !hasFinalValidationDate) return "unvalidated";

  return status || "unvalidated";
}

function getDeviceValidationTitle(item: GenericItem, fallbackLabel: string) {
  const requestStatus = pick(item, ["latest_validation_request_status"]);
  if (requestStatus === "-") return fallbackLabel;

  const requestCode = pick(item, ["latest_validation_request_code"]);
  const submittedBy = pick(item, ["latest_validation_submitted_by_name"]);
  const submittedAt = formatDateTime(pick(item, ["latest_validation_submitted_at"]));
  return [
    fallbackLabel,
    requestCode !== "-" ? `Request: ${requestCode}` : null,
    submittedBy !== "-" ? `Validator: ${submittedBy}` : null,
    submittedAt !== "-" ? `Submit: ${submittedAt}` : null,
  ].filter(Boolean).join(" | ");
}

function renderRouteTypeTags(value: unknown) {
  const arr = Array.isArray(value) ? value.filter(Boolean) : [];
  if (!arr.length) {
    return <Badge variant="secondary" className="text-xs font-normal">ALL</Badge>;
  }
  if (arr.includes("_NONE_")) {
    return <Badge variant="outline" className="text-xs font-normal text-destructive border-destructive/50">NONE</Badge>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {arr.map((type: string) => (
        <Badge key={type} variant="outline" className="text-xs font-normal">{type}</Badge>
      ))}
    </div>
  );
}

function renderDeviceTypeTags(value: unknown) {
  const arr = Array.isArray(value) ? value.filter(Boolean) : [];
  if (!arr.length) return <span className="text-xs text-muted-foreground">-</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {arr.map((type: string) => (
        <Badge key={type} variant="outline" className="text-xs font-normal">{type}</Badge>
      ))}
    </div>
  );
}

function renderDeviceIconCell(iconName: string) {
  const normalized = iconName === "-" ? "HardDrive" : iconName;
  const DeviceIcon = getDeviceIcon(normalized);
  return (
    <div className="flex items-center justify-center" title={normalized}>
      <DeviceIcon className="size-4 text-muted-foreground" />
    </div>
  );
}

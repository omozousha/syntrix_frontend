"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Download, Filter, Search } from "lucide-react";
import { AppLoading } from "@/components/app-loading-new";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Combobox } from "@/components/ui/combobox";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSession } from "@/components/session-context";
import { useTranslate, type TFn } from "@/lib/use-locale";
import { apiFetch, type PaginatedResponse } from "@/lib/api";
import {
  AUDIT_RESOURCE_LABELS,
  ENTITY_LABELS,
  EXACT_ACTION_FILTERS,
  getActionLabel,
  getActionOptions,
} from "@/lib/audit-labels";

type AuditLogItem = {
  id: string;
  actor_user_id?: string | null;
  action_name?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  before_data?: Record<string, unknown> | null;
  after_data?: Record<string, unknown> | null;
  created_at?: string | null;
};

type UserItem = {
  id: string;
  full_name?: string | null;
  email?: string | null;
};

/* Module-level user map cache — TTL 5 minutes, shared across remounts */
let _userMapCache: Record<string, string> | null = null;
let _userMapCacheAt = 0;
const USER_MAP_TTL_MS = 5 * 60 * 1000;

export default function AuditTrailPage() {
  const { t, locale } = useTranslate();
  const searchParams = useSearchParams();
  const { token, me } = useSession();
  const [rows, setRows] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [requestIdInput, setRequestIdInput] = useState(searchParams.get("request_id") || "");
  const [requestIdFilter, setRequestIdFilter] = useState(searchParams.get("request_id") || "");
  const [dateRangeInput, setDateRangeInput] = useState<DateRange | undefined>();
  const [dateRangeFilter, setDateRangeFilter] = useState<DateRange | undefined>();
  const [actionFilter, setActionFilter] = useState("__all");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [pageInput, setPageInput] = useState("1");
  const [userMap, setUserMap] = useState<Record<string, string>>({});
  const entityTypeFilter = (searchParams.get("entity_type") || "").trim();
  const entityIdFilter = (searchParams.get("entity_id") || "").trim();
  const dateFromFilter = toIsoDateBoundary(dateRangeFilter?.from, false);
  const dateToFilter = toIsoDateBoundary(dateRangeFilter?.to || dateRangeFilter?.from, true);

  useEffect(() => {
    if (!entityIdFilter) return;
    setPage(1);
  }, [entityIdFilter]);

  useEffect(() => {
    if (me.role !== "admin") {
      setRows([]);
      setLoading(false);
      setError(t("audit.adminOnly"));
      return;
    }
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(limit),
        });
        if (search.trim()) query.set("q", search.trim());
        if (requestIdFilter.trim()) query.set("request_id", requestIdFilter.trim());
        if (entityTypeFilter) query.set("entity_type", entityTypeFilter);
        if (entityIdFilter) query.set("entity_id", entityIdFilter);
        if (dateFromFilter) query.set("created_from", dateFromFilter);
        if (dateToFilter) query.set("created_to", dateToFilter);
        if (actionFilter !== "__all") {
          if (EXACT_ACTION_FILTERS.has(actionFilter)) query.set("action_name_in", actionFilter);
          else if (actionFilter.includes(",")) query.set("action_name_contains_any", actionFilter);
          else query.set("action_name_contains", actionFilter);
        }

        const payload = await apiFetch<PaginatedResponse<AuditLogItem>>(`/auditLogs?${query.toString()}`, { token });
        let data = payload.data || [];

        if (entityTypeFilter) {
          data = data.filter((item) => (item.entity_type || "").toLowerCase() === entityTypeFilter.toLowerCase());
        }
        if (entityIdFilter) data = data.filter((item) => String(item.entity_id || "").toLowerCase() === entityIdFilter.toLowerCase());

        if (!cancelled) {
          setRows(data);
          setTotal(payload.meta?.total ?? data.length);
          setPageInput(String(page));
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message || t("audit.loadFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [token, me.role, page, limit, search, requestIdFilter, actionFilter, entityTypeFilter, entityIdFilter, dateFromFilter, dateToFilter]);

  useEffect(() => {
    if (me.role !== "admin") return;
    let cancelled = false;

    async function run() {
      // Gunakan cache jika masih segar (TTL 5 menit)
      if (_userMapCache && Date.now() - _userMapCacheAt < USER_MAP_TTL_MS) {
        setUserMap(_userMapCache);
        return;
      }
      try {
        const payload = await apiFetch<PaginatedResponse<UserItem>>("/users?page=1&limit=200", { token });
        if (cancelled) return;
        const nextMap: Record<string, string> = {};
        (payload.data || []).forEach((user) => {
          if (!user.id) return;
          nextMap[user.id] = user.full_name?.trim() || user.email?.trim() || "";
        });
        _userMapCache = nextMap;
        _userMapCacheAt = Date.now();
        if (!cancelled) setUserMap(nextMap);
      } catch {
        if (!cancelled) setUserMap({});
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [token, me.role]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const pageNumbers = useMemo(() => buildPageNumbers(page, totalPages), [page, totalPages]);
  const activeFilterCount = [
    search,
    requestIdFilter,
    dateRangeFilter?.from ? "date-range" : "",
    actionFilter !== "__all" ? actionFilter : "",
    entityTypeFilter,
    entityIdFilter,
  ].filter(Boolean).length;

  function applyFilters() {
    setPage(1);
    setSearch(searchInput.trim());
    setRequestIdFilter(requestIdInput.trim());
    setDateRangeFilter(dateRangeInput);
    setExpandedIds(new Set());
  }

  function resetFilters() {
    setPage(1);
    setSearchInput("");
    setSearch("");
    setRequestIdInput("");
    setRequestIdFilter("");
    setDateRangeInput(undefined);
    setDateRangeFilter(undefined);
    setActionFilter("__all");
    setExpandedIds(new Set());
  }

  function goToPage(nextPage: number) {
    const safePage = Math.min(totalPages, Math.max(1, nextPage));
    setPage(safePage);
    setPageInput(String(safePage));
  }

  function exportVisibleCsv() {
    downloadCsv(
      `syntrix-audit-trail-page-${page}.csv`,
      rows.map((item) => ({
        waktu: formatDateTime(item.created_at, locale),
        action: formatAction(item.action_name, t),
        entity: formatEntityName(item, t),
        actor: formatActorName(item.actor_user_id, userMap, t),
        ip_address: item.ip_address || "-",
        request_id: getAuditRequestId(item) || "-",
        entity_id: item.entity_id || "-",
        user_agent: item.user_agent || "-",
      })),
    );
  }

  return (
    <ScrollArea className="h-full min-h-0 w-full">
      <div className="space-y-4 pr-3">
        <Card className="overflow-hidden">
          <CardHeader className="border-b bg-muted/20">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>{t("audit.title")}</CardTitle>
                <CardDescription>{t("audit.description")}</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{t("audit.adminOnlyTitle")}</Badge>
                <Badge variant="secondary">{t("audit.logCount", { total })}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 p-3 md:p-4">
            <div className="rounded-2xl border border-border/40 bg-muted/10 p-1.5 shadow-xs dark:bg-white/[0.02]">
              <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-background p-3">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Filter className="size-4 text-muted-foreground" />
                  {t("audit.filterTitle")}
                  {activeFilterCount ? <Badge variant="secondary">{t("audit.activeCount", { count: activeFilterCount })}</Badge> : null}
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} disabled={loading || !activeFilterCount}>
                  {t("audit.reset")}
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                <div className="relative min-w-0">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") applyFilters();
                    }}
                    placeholder={t("audit.searchPlaceholder")}
                    className="pl-8"
                  />
                </div>
                <Input
                  value={requestIdInput}
                  onChange={(event) => setRequestIdInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") applyFilters();
                  }}
                  placeholder={t("audit.requestIdPlaceholder")}
                />
                <AuditDateRangePicker value={dateRangeInput} onChange={setDateRangeInput} t={t} locale={locale} />
                <Combobox
                  value={actionFilter}
                  onValueChange={(value) => {
                    setPage(1);
                    setActionFilter(value);
                  }}
                  options={getActionOptions(t)}
                />
                <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-2 2xl:col-span-1 2xl:grid-cols-[120px_128px]">
                  <Select
                    value={String(limit)}
                    onValueChange={(value) => {
                      setPage(1);
                      setLimit(Number(value));
                    }}
                  >
                    <SelectTrigger className="w-full min-w-[8.5rem]">
                      <SelectValue placeholder={t("audit.perPage", { count: limit })} />
                    </SelectTrigger>
                    <SelectContent align="start" className="min-w-[8.5rem]">
                      <SelectItem value="10">{t("audit.perPage", { count: 10 })}</SelectItem>
                      <SelectItem value="20">{t("audit.perPage", { count: 20 })}</SelectItem>
                      <SelectItem value="50">{t("audit.perPage", { count: 50 })}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button type="button" onClick={applyFilters} className="whitespace-nowrap">
                    {t("audit.apply")}
                  </Button>
                </div>
              </div>
              </div>
            </div>
            {(entityTypeFilter || entityIdFilter || requestIdFilter.trim() || dateRangeFilter?.from) ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{t("audit.presetFilter")}</span>
                {entityTypeFilter ? <Badge variant="outline">entity: {entityTypeFilter}</Badge> : null}
                {entityIdFilter ? <Badge variant="outline">id: {entityIdFilter}</Badge> : null}
                {requestIdFilter.trim() ? <Badge variant="outline">request: {requestIdFilter.trim()}</Badge> : null}
                {dateRangeFilter?.from ? <Badge variant="outline">{t("audit.badgeDate")}: {formatDateRangeLabel(dateRangeFilter, locale)}</Badge> : null}
              </div>
            ) : null}

            {loading ? (
              <DataTableSkeleton
                columnCount={5}
                columnWidths={["w-36", "w-20", "w-44", "w-28", "w-16"]}
                rowCount={8}
                showCheckbox={false}
                ariaLabel={t("audit.loading")}
              />
            ) : error ? (
              <AppLoading label={error} variant="error" />
            ) : (
              <AuditTrailTable
                rows={rows}
                userMap={userMap}
                expandedIds={expandedIds}
                t={t}
                locale={locale}
                onToggleExpanded={(id) => {
                  setExpandedIds((current) => {
                    const next = new Set(current);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  });
                }}
              />
            )}

            <div className="flex flex-col gap-3 text-sm text-muted-foreground lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] tabular-nums">
                  {rows.length
                    ? t("audit.showingEntries", {
                        start: (page - 1) * limit + 1,
                        end: Math.min(page * limit, total),
                        total,
                      })
                    : t("audit.totalData", { total })}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={exportVisibleCsv} disabled={!rows.length || loading}>
                  <Download className="mr-2 size-4" />
                  {t("audit.exportCsv")}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => goToPage(page - 1)}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                {pageNumbers.map((item, index) =>
                  item === "dots" ? (
                    <span key={`${item}-${index}`} className="px-1">...</span>
                  ) : (
                    <Button
                      key={item}
                      type="button"
                      variant={item === page ? "default" : "outline"}
                      size="sm"
                      className="h-8 min-w-8 px-2"
                      disabled={loading}
                      onClick={() => goToPage(item)}
                    >
                      {item}
                    </Button>
                  ),
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading || page * limit >= total}
                  onClick={() => goToPage(page + 1)}
                >
                  <ChevronRight className="size-4" />
                </Button>
                <form
                  className="ml-1 flex items-center gap-1"
                  onSubmit={(event) => {
                    event.preventDefault();
                    goToPage(Number(pageInput));
                  }}
                >
                  <Input
                    value={pageInput}
                    onChange={(event) => setPageInput(event.target.value.replace(/\D/g, ""))}
                    className="h-8 w-16 text-center"
                    aria-label={t("audit.goToPageAria")}
                  />
                  <span>/ {totalPages}</span>
                </form>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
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

function AuditTrailTable({
  rows,
  userMap,
  expandedIds,
  t,
  locale,
  onToggleExpanded,
}: {
  rows: AuditLogItem[];
  userMap: Record<string, string>;
  expandedIds: Set<string>;
  t: TFn;
  locale?: string;
  onToggleExpanded: (id: string) => void;
}) {
  if (!rows.length) {
    return (
      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
        {t("audit.empty")}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border bg-card">
      <div className="divide-y 2xl:hidden">
        {rows.map((item) => {
          const expanded = expandedIds.has(item.id);
          const requestId = getAuditRequestId(item);
          const isValidationPair = isValidationWorkflowAction(item.action_name);
          return (
            <div
              key={item.id}
              className={`min-w-0 p-3 ${isValidationPair ? "border-l-4 border-l-validation/60 bg-validation/10 dark:bg-validation/15" : ""}`}
            >
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <Badge variant="outline" className="max-w-full whitespace-normal text-left text-xs font-medium">
                    {formatAction(item.action_name, t)}
                  </Badge>
                  <p className="break-words text-sm font-medium">{formatEntityName(item, t)}</p>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                    <span>{formatDateTime(item.created_at, locale)}</span>
                    {requestId ? <span>{requestId}</span> : null}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onToggleExpanded(item.id)}
                  aria-label={
                    expanded
                      ? t("audit.closeDetailAria", { action: formatAction(item.action_name, t) })
                      : t("audit.openDetailAria", {
                          action: formatAction(item.action_name, t),
                          date: formatDateTime(item.created_at, locale),
                        })
                  }
                  className="shrink-0"
                >
                  <ChevronDown className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                </Button>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                <AuditMiniField label="Actor" value={formatActorName(item.actor_user_id, userMap, t)} />
                <AuditMiniField label="IP" value={item.ip_address || "-"} />
              </div>
              {expanded ? (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-2">
                    <AuditDetailBlock title="User Agent" value={item.user_agent || "-"} />
                    <AuditDetailBlock title="Entity ID" value={item.entity_id || "-"} />
                  </div>
                  <div className="grid gap-2">
                    <AuditJsonBlock title="Before Data" value={item.before_data} />
                    <AuditJsonBlock title="After Data" value={item.after_data} />
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="hidden overflow-x-auto 2xl:block">
        <Table className="min-w-[920px]">
          <TableHeader className="bg-muted/30 border-b border-border/60">
            <TableRow>
              <TableHead className="w-10" />
              <TableHead className="w-[160px]">{t("audit.colTime")}</TableHead>
              <TableHead>{t("audit.colAction")}</TableHead>
              <TableHead>{t("audit.colEntity")}</TableHead>
              <TableHead className="w-[180px]">{t("audit.colActor")}</TableHead>
              <TableHead className="w-[140px]">{t("audit.colIp")}</TableHead>
              <TableHead className="w-[110px]">{t("audit.colDetail")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((item) => {
              const expanded = expandedIds.has(item.id);
              const requestId = getAuditRequestId(item);
              const isValidationPair = isValidationWorkflowAction(item.action_name);
              return (
                <Fragment key={item.id}>
                  <TableRow
                    className={isValidationPair ? "border-l-4 border-l-validation/60 bg-validation/10 dark:bg-validation/15" : undefined}
                  >
                    <TableCell className="px-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onToggleExpanded(item.id)}
                        aria-label={
                          expanded
                            ? t("audit.closeDetailAria", { action: formatAction(item.action_name, t) })
                            : t("audit.openDetailAria", {
                                action: formatAction(item.action_name, t),
                                date: formatDateTime(item.created_at, locale),
                              })
                        }
                      >
                        <ChevronDown className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                      </Button>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-[10px] tabular-nums text-muted-foreground">{formatDateTime(item.created_at, locale)}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant="outline" className="max-w-full whitespace-normal text-left text-xs font-medium">
                          {formatAction(item.action_name, t)}
                        </Badge>
                        {requestId ? <p className="font-mono text-[10px] tabular-nums text-muted-foreground">{requestId}</p> : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">{formatEntityName(item, t)}</p>
                        <p className="font-mono text-[10px] tabular-nums text-muted-foreground">{formatEntityType(item.entity_type || "-")}</p>
                      </div>
                    </TableCell>
                    <TableCell className="break-words text-sm">{formatActorName(item.actor_user_id, userMap, t)}</TableCell>
                    <TableCell className="whitespace-nowrap font-mono tabular-nums text-xs">{item.ip_address || "-"}</TableCell>
                    <TableCell>
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => onToggleExpanded(item.id)}>
                        {expanded ? t("audit.close") : t("audit.view")}
                      </Button>
                    </TableCell>
                  </TableRow>
                  {expanded ? (
                    <TableRow className="bg-muted/20">
                      <TableCell />
                      <TableCell colSpan={6} className="space-y-3 py-3">
                        <div className="grid gap-3 md:grid-cols-2">
                          <AuditDetailBlock title="User Agent" value={item.user_agent || "-"} />
                          <AuditDetailBlock title="Entity ID" value={item.entity_id || "-"} />
                        </div>
                        <div className="grid gap-3 lg:grid-cols-2">
                          <AuditJsonBlock title="Before Data" value={item.before_data} />
                          <AuditJsonBlock title="After Data" value={item.after_data} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AuditMiniField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-card px-2 py-1.5 shadow-2xs">
      <p className="text-[9px] font-medium uppercase text-muted-foreground">{label}</p>
      <p className="break-words text-xs">{value}</p>
    </div>
  );
}

function AuditDateRangePicker({
  value,
  onChange,
  t,
  locale,
}: {
  value?: DateRange;
  onChange: (value: DateRange | undefined) => void;
  t: TFn;
  locale?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={`min-w-0 justify-start px-2 text-left font-normal ${value?.from ? "" : "text-muted-foreground"}`}
          aria-label={t("audit.dateRangeAria")}
        >
          <CalendarDays className="size-4" />
          <span className="truncate">{value?.from ? formatDateRangeLabel(value, locale) : t("audit.dateRangePlaceholder")}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={value}
          onSelect={onChange}
          captionLayout="label"
        />
      </PopoverContent>
    </Popover>
  );
}

function AuditDetailBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-card p-2 shadow-2xs">
      <p className="text-[10px] font-medium uppercase text-muted-foreground">{title}</p>
      <p className="mt-1 break-words font-mono text-xs">{value}</p>
    </div>
  );
}

function AuditJsonBlock({ title, value }: { title: string; value?: Record<string, unknown> | null }) {
  return (
    <Collapsible className="min-w-0 rounded-xl border border-border/60 bg-card p-2 shadow-2xs">
      <CollapsibleTrigger asChild>
        <Button type="button" variant="ghost" className="h-7 w-full justify-between px-2 text-xs font-medium">
          {title}
          <ChevronDown className="size-3.5" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <pre className="mt-2 max-h-56 overflow-auto rounded-md border border-border/60 bg-muted/20 p-2 text-[11px] thin-scrollbar">
          {JSON.stringify(value || {}, null, 2)}
        </pre>
      </CollapsibleContent>
    </Collapsible>
  );
}

function formatAction(value: string | null | undefined, t: TFn) {
  const text = (value || "").trim();
  if (!text) return "-";
  const mapped = getActionLabel(text, t);
  if (mapped) return mapped;
  const [action, entity] = text.split(":");
  if (!entity) return toTitleCase(text.replaceAll("_", " "));
  const entityLabel = formatAuditResourceName(entity);
  if (action === "create") return t("audit.verbCreate", { entity: entityLabel });
  if (action === "update") return t("audit.verbUpdate", { entity: entityLabel });
  if (action === "delete" || action === "soft_delete") return t("audit.verbDelete", { entity: entityLabel });
  if (action === "restore") return t("audit.verbRestore", { entity: entityLabel });
  if (action === "purge") return t("audit.verbPurge", { entity: entityLabel });
  if (action === "import") return t("audit.verbImport", { entity: entityLabel });
  if (action === "provision_ports") return t("audit.verbProvision", { entity: entityLabel });
  return `${toTitleCase(action.replaceAll("_", " "))} ${entityLabel}`;
}

function formatAuditResourceName(value: string) {
  return AUDIT_RESOURCE_LABELS[value] || formatEntityType(value);
}

function getAuditRequestId(item: AuditLogItem) {
  const beforeRequest = item.before_data?.request_id;
  const afterRequest = item.after_data?.request_id;
  const requestId = String(afterRequest || beforeRequest || "").trim();
  if (requestId) return requestId;
  return "";
}

function isValidationWorkflowAction(value?: string | null) {
  const action = String(value || "");
  return action.startsWith("validation_request_");
}

function buildPageNumbers(currentPage: number, totalPages: number): Array<number | "dots"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
  const sorted = Array.from(pages)
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((left, right) => left - right);

  const result: Array<number | "dots"> = [];
  sorted.forEach((pageNumber, index) => {
    const previous = sorted[index - 1];
    if (previous && pageNumber - previous > 1) result.push("dots");
    result.push(pageNumber);
  });
  return result;
}

function toIsoDateBoundary(value: Date | undefined, endOfDay: boolean) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  date.setHours(endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  return date.toISOString();
}

function formatDateRangeLabel(value: DateRange, locale = "id") {
  if (!value.from) return "-";
  if (!value.to) return formatDateOnly(value.from, locale);
  return `${formatDateOnly(value.from, locale)} - ${formatDateOnly(value.to, locale)}`;
}

function formatDateOnly(value: Date, locale = "id") {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(value);
}

function downloadCsv(filename: string, rows: Array<Record<string, string>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvCell(value: string) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function formatActorName(actorUserId: string | null | undefined, userMap: Record<string, string>, t: TFn) {
  if (!actorUserId) return "-";
  return userMap[actorUserId] || t("audit.userUnavailable");
}

function formatEntityName(item: AuditLogItem, t: TFn) {
  const entityType = (item.entity_type || "").trim();
  const sources = getAuditEntitySources(item);
  const pick = (...keys: string[]) => {
    for (const source of sources) {
      for (const key of keys) {
        const value = source?.[key];
        if (value === null || value === undefined) continue;
        const text = String(value).trim();
        if (text) return text;
      }
    }
    return "";
  };

  const fallback = t("audit.dataUnavailable");
  if (!entityType) return fallback;

  if (entityType === "validation_requests") {
    const label = pick(
      "entity_label",
      "device_name",
      "document_title",
      "document_name",
      "as_built_document_name",
      "request_title",
      "request_name",
    );
    const requestId = pick("request_id");
    if (label && requestId && label !== requestId) return `${label} (${requestId})`;
    return label || requestId || fallback;
  }
  if (entityType === "regions") return pick("region_name", "region_code") || fallback;
  if (entityType === "deviceTypes") return pick("device_type_name", "device_type_key") || fallback;
  if (entityType === "popTypes") return pick("pop_type_name", "pop_type_code") || fallback;
  if (entityType === "manufacturers") return pick("manufacturer_name", "manufacturer_code") || fallback;
  if (entityType === "brands") return pick("brand_name", "brand_code") || fallback;
  if (entityType === "assetModels") return pick("model_name", "model_code") || fallback;
  if (entityType === "provinces") return pick("province_name") || fallback;
  if (entityType === "cities") return pick("city_name", "city_code") || fallback;
  if (entityType === "pops") return pick("pop_name", "pop_code") || fallback;
  if (entityType === "devices") return pick("device_name", "device_code", "inventory_id", "device_id") || fallback;
  if (entityType === "projects") return pick("project_name", "project_code") || fallback;
  if (entityType === "routes") return pick("route_name", "route_code") || fallback;
  if (entityType === "poles") return pick("pole_number", "pole_code") || fallback;
  if (entityType === "devicePorts") return pick("port_label", "port_index") || fallback;
  if (entityType === "validations") return pick("device_name", "validation_type", "status") || fallback;
  if (entityType === "app_user") return pick("full_name", "email", "user_code") || fallback;
  if (entityType === "attachments") return pick("file_name", "original_name", "attachment_name") || fallback;
  if (entityType === "import_job") return pick("file_name", "entity_type", "status") || fallback;

  return pick("entity_label", "name", "title", "code") || fallback;
}

function getAuditEntitySources(item: AuditLogItem): Array<Record<string, unknown>> {
  const sources: Array<Record<string, unknown>> = [];
  [item.after_data, item.before_data].forEach((source) => {
    if (!isRecord(source)) return;
    sources.push(source);
    [
      "device",
      "pop",
      "project",
      "route",
      "pole",
      "port",
      "document",
      "request",
      "validation",
      "payload",
      "payload_snapshot",
      "field_validation",
    ].forEach((key) => {
      const nested = source[key];
      if (isRecord(nested)) sources.push(nested);
    });
  });
  return sources;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function formatEntityType(value: string) {
  return ENTITY_LABELS[value] || toTitleCase(value.replaceAll("_", " "));
}

function toTitleCase(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

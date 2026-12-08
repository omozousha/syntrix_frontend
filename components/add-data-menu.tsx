"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { OdpCreateModeDialog } from "@/components/features/data-management/device-list/odp-create-mode-dialog";
import { CreateModeDialog, type CreateModeDialogEntityType } from "@/components/features/data-management/device-list/create-mode-dialog";
import {
  Box,
  Boxes,
  Building2,
  Cable,
  CircleDot,
  FolderPlus,
  HardDrive,
  LibraryBig,
  MapPinned,
  Monitor,
  Network,
  Plus,
  RadioTower,
  Router as RouterIcon,
  Server,
  Sparkles,
  Split,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useSession } from "@/components/session-context";
import { useTranslate } from "@/lib/use-locale";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch, type PaginatedResponse } from "@/lib/api";
import { Button } from "@/components/ui/button";

type DeviceTypeRow = {
  id: string;
  device_type_key: string;
  device_type_name?: string | null;
  icon_name?: string | null;
  is_active?: boolean;
  sort_order?: number;
};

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
  OLT: Server,
  SWITCH: Network,
  ROUTER: RouterIcon,
  ONT: Monitor,
  OTB: Box,
  JC: Split,
  ODC: Boxes,
  ODP: RadioTower,
  CABLE: Cable,
};

const FALLBACK_DEVICE_TYPES = [
  { key: "OLT", label: "OLT", iconName: "Server" },
  { key: "SWITCH", label: "Switch", iconName: "Network" },
  { key: "ROUTER", label: "Router", iconName: "Router" },
  { key: "ONT", label: "ONT", iconName: "Monitor" },
  { key: "OTB", label: "OTB", iconName: "Box" },
  { key: "JC", label: "JC", iconName: "Split" },
  { key: "ODC", label: "ODC", iconName: "Boxes" },
  { key: "ODP", label: "ODP", iconName: "RadioTower" },
  { key: "CABLE", label: "Cable", iconName: "Cable" },
];

function getDeviceIcon(iconName?: string | null, deviceTypeKey?: string | null) {
  return (
    DEVICE_ICON_MAP[iconName || ""] ||
    DEVICE_ICON_MAP[deviceTypeKey || ""] ||
    HardDrive
  );
}

type AddDataMenuProps = {
  canCreatePop?: boolean;
  canCreateDevice?: boolean;
  canManageMaster?: boolean;
};

export function AddDataMenu({
  canCreatePop = true,
  canCreateDevice = true,
  canManageMaster = false,
}: AddDataMenuProps) {
  const { token } = useSession();
  const { t } = useTranslate();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deviceTypes, setDeviceTypes] = useState<DeviceTypeRow[]>([]);
  const [odpDialogOpen, setOdpDialogOpen] = useState(false);
  const [createModeDialogOpen, setCreateModeDialogOpen] = useState<CreateModeDialogEntityType | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDeviceTypes() {
      try {
        const result = await apiFetch<PaginatedResponse<DeviceTypeRow>>(
          "/deviceTypes?page=1&limit=200&is_active=true",
          { token },
        );
        if (cancelled) return;
        const rows = (result.data || [])
          .filter((item: DeviceTypeRow) => item.device_type_key)
          .sort((a: DeviceTypeRow, b: DeviceTypeRow) => (a.sort_order || 0) - (b.sort_order || 0));
        setDeviceTypes(rows);
      } catch {
        if (!cancelled) setDeviceTypes([]);
      }
    }

    void loadDeviceTypes();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const hasAnyAction = useMemo(
    () => canCreatePop || canCreateDevice || canManageMaster,
    [canCreateDevice, canCreatePop, canManageMaster],
  );

  if (!hasAnyAction) return null;

  function go(path: string) {
    setOpen(false);
    router.push(path);
  }

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button type="button" className="w-full sm:w-auto justify-center gap-2">
            <Plus className="size-4" />
            {t("addMenu.trigger")}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" collisionPadding={12} className="w-[calc(100vw-2rem)] sm:w-80 max-w-sm p-2">
          <div className="mb-1 flex items-center justify-between px-1">
            <DropdownMenuLabel className="px-0">{t("addMenu.header")}</DropdownMenuLabel>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={() => setOpen(false)}
            >
              <Plus className="size-4 rotate-45" />
            </Button>
          </div>

          {canCreatePop && (
            <DropdownMenuItem
              className="items-start gap-3 py-2"
              onSelect={() => {
                setOpen(false);
                setCreateModeDialogOpen("POP");
              }}
            >
              <FolderPlus className="mt-0.5 size-4 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{t("addMenu.popTitle")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("addMenu.popDesc")}
                </p>
              </div>
            </DropdownMenuItem>
          )}

          {canCreateDevice && (
            <DropdownMenuItem
              className="items-start gap-3 py-2"
              onSelect={() => go("/data-management/create?kind=project")}
            >
              <Sparkles className="mt-0.5 size-4 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{t("addMenu.projectTitle")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("addMenu.projectDesc")}
                </p>
              </div>
            </DropdownMenuItem>
          )}

          {canCreatePop && (
            <DropdownMenuItem
              disabled
              aria-disabled="true"
              className="items-start gap-3 py-2 opacity-50"
              onSelect={(event) => event.preventDefault()}
            >
              <UserRound className="mt-0.5 size-4 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{t("addMenu.customerTitle")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("addMenu.customerDesc")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("addMenu.customerSyncedFromOss")}
                </p>
              </div>
            </DropdownMenuItem>
          )}

          {canCreateDevice && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="items-start gap-3 py-2">
                <RouterIcon className="mt-0.5 size-4 text-muted-foreground" />
                <div className="space-y-0.5 text-left">
                  <p className="text-sm font-medium">{t("addMenu.deviceTitle")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("addMenu.deviceDesc")}
                  </p>
                </div>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-56">
                {(deviceTypes.length > 0
                  ? deviceTypes.map((item) => ({
                      key: item.device_type_key,
                      label: item.device_type_name || item.device_type_key,
                      iconName: item.icon_name,
                    }))
                  : FALLBACK_DEVICE_TYPES
                ).map((type) => {
                  const DeviceIcon = getDeviceIcon(type.iconName, type.key);
                  return (
                    <DropdownMenuItem
                      key={type.key}
                      className="gap-2"
                      onSelect={() => {
                        setOpen(false);
                        if (type.key === "ODP") {
                          setOdpDialogOpen(true);
                        } else if (
                          type.key === "ODC" ||
                          type.key === "OLT" ||
                          type.key === "OTB"
                        ) {
                          setCreateModeDialogOpen(type.key as CreateModeDialogEntityType);
                        } else {
                          router.push(
                            `/data-management/create?kind=device&type=${encodeURIComponent(
                              type.key,
                            )}`,
                          );
                        }
                      }}
                    >
                      <DeviceIcon className="size-4 text-muted-foreground" />
                      {type.label}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}

          {canManageMaster && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="items-start gap-3 py-2"
                onSelect={() => go("/master-data")}
              >
                <LibraryBig className="mt-0.5 size-4 text-muted-foreground" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{t("addMenu.masterDataTitle")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("addMenu.masterDataDesc")}
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="items-start gap-3 py-2"
                onSelect={() =>
                  go("/master-data/list/master-device-types")
                }
              >
                <Boxes className="mt-0.5 size-4 text-muted-foreground" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{t("addMenu.deviceTypesTitle")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("addMenu.deviceTypesDesc")}
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="items-start gap-3 py-2"
                onSelect={() => go("/master-data/list/master-manufacturers")}
              >
                <Building2 className="mt-0.5 size-4 text-muted-foreground" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{t("addMenu.manufacturersTitle")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("addMenu.manufacturersDesc")}
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="items-start gap-3 py-2"
                onSelect={() => go("/master-data/list/master-tenants")}
              >
                <Building2 className="mt-0.5 size-4 text-muted-foreground" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{t("addMenu.tenantsTitle")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("addMenu.tenantsDesc")}
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="items-start gap-3 py-2"
                onSelect={() => go("/master-data/list/master-provinces")}
              >
                <MapPinned className="mt-0.5 size-4 text-muted-foreground" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{t("addMenu.provincesTitle")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("addMenu.provincesDesc")}
                  </p>
                </div>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <OdpCreateModeDialog
        open={odpDialogOpen}
        onOpenChange={setOdpDialogOpen}
      />

      {createModeDialogOpen && (
        <CreateModeDialog
          open={Boolean(createModeDialogOpen)}
          onOpenChange={(open) => {
            if (!open) setCreateModeDialogOpen(null);
          }}
          entityType={createModeDialogOpen}
        />
      )}
    </>
  );
}

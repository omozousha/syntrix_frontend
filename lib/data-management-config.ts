export type DataCategory = {
  slug: string;
  label: string;
  description: string;
  resource:
    | "pops"
    | "devices"
    | "poles"
    | "customers"
    | "routes"
    | "projects"
    | "regions"
    | "deviceTypes"
    | "topologyRelationRules"
    | "linkBudgetParameters"
    | "popTypes"
    | "routeTypes"
    | "odpTypes"
    | "installationTypes"
    | "serviceTypes"
    | "tenants"
    | "manufacturers"
    | "brands"
    | "assetModels"
    | "splitterProfiles"
    | "cableTypes"
    | "closureTypes"
    | "coreCapacities"
    | "deviceCoreCapacities"
    | "provinces"
    | "cities";
  deviceTypeKey?: string;
  group?: "asset" | "master";
  supportsBulkImport?: boolean;
};

export const DATA_CATEGORIES: DataCategory[] = [
  { slug: "pop", label: "POP", description: "Point of Presence", resource: "pops", group: "asset", supportsBulkImport: true },
  { slug: "olt", label: "OLT", description: "Optical Line Terminal", resource: "devices", deviceTypeKey: "OLT", group: "asset", supportsBulkImport: true },
  { slug: "switch", label: "Switch", description: "Network switch asset", resource: "devices", deviceTypeKey: "SWITCH", group: "asset" },
  { slug: "router", label: "Router", description: "Routing device asset", resource: "devices", deviceTypeKey: "ROUTER", group: "asset" },
  { slug: "ont", label: "ONT", description: "Optical Network Terminal", resource: "devices", deviceTypeKey: "ONT", group: "asset" },
  { slug: "otb", label: "OTB", description: "Optical Termination Box", resource: "devices", deviceTypeKey: "OTB", group: "asset", supportsBulkImport: true },
  { slug: "jc", label: "JC", description: "Joint Closure asset", resource: "devices", deviceTypeKey: "JC", group: "asset" },
  { slug: "odc", label: "ODC", description: "Optical Distribution Cabinet", resource: "devices", deviceTypeKey: "ODC", group: "asset", supportsBulkImport: true },
  { slug: "odp", label: "ODP", description: "Optical Distribution Point", resource: "devices", deviceTypeKey: "ODP", group: "asset", supportsBulkImport: true },
  { slug: "cable", label: "Cable", description: "Fiber cable asset", resource: "devices", deviceTypeKey: "CABLE", group: "asset" },
  { slug: "rack", label: "Rack", description: "Cabinet/Rack perangkat", resource: "devices", deviceTypeKey: "RACK", group: "asset" },
  { slug: "rectifier", label: "Rectifier", description: "Rectifier & power system", resource: "devices", deviceTypeKey: "RECTIFIER", group: "asset" },
  { slug: "pole", label: "Pole", description: "Tiang jaringan", resource: "poles", group: "asset" },
  { slug: "customer", label: "Customer", description: "Pelanggan dan titik layanan", resource: "customers", group: "asset", supportsBulkImport: true },
  { slug: "projects", label: "Projects", description: "Proyek aktif dan arsip", resource: "projects", group: "asset" },

  { slug: "master-regions", label: "Regions", description: "Master region", resource: "regions", group: "master" },
  { slug: "master-device-types", label: "Device Types", description: "Master tipe perangkat", resource: "deviceTypes", group: "master" },
  { slug: "master-topology-relation-rules", label: "Topology Relation Rules", description: "Master aturan peer topology front/rear", resource: "topologyRelationRules", group: "master" },
  { slug: "master-link-budget-parameters", label: "Link Budget Parameters", description: "Master konstanta dan threshold link budget", resource: "linkBudgetParameters", group: "master" },
  { slug: "master-pop-types", label: "POP Types", description: "Master tipe POP", resource: "popTypes", group: "master" },
  { slug: "master-route-types", label: "Route Types", description: "Master tipe route", resource: "routeTypes", group: "master" },
  { slug: "master-odp-types", label: "ODP Types", description: "Master tipe ODP", resource: "odpTypes", group: "master" },
  { slug: "master-installation-types", label: "Installation Types", description: "Master jenis instalasi", resource: "installationTypes", group: "master" },
  { slug: "master-service-types", label: "Service Types", description: "Master jenis layanan customer", resource: "serviceTypes", group: "master" },
  { slug: "master-tenants", label: "Tenants", description: "Master tenant perangkat", resource: "tenants", group: "master" },
  { slug: "master-manufacturers", label: "Manufacturers", description: "Master manufacturer", resource: "manufacturers", group: "master" },
  { slug: "master-brands", label: "Brands", description: "Master brand", resource: "brands", group: "master" },
  { slug: "master-models", label: "Models", description: "Master model perangkat", resource: "assetModels", group: "master" },
  { slug: "master-cable-types", label: "Cable Types", description: "Master tipe kabel fiber optik", resource: "cableTypes", group: "master" },
  { slug: "master-closure-types", label: "Closure Types", description: "Master tipe joint closure (kapasitas dan kapabilitas)", resource: "closureTypes", group: "master" },
  { slug: "master-core-capacities", label: "Core Capacities Cable", description: "Master kapasitas core kabel fiber optik", resource: "coreCapacities", group: "master" },
  { slug: "master-device-core-capacities", label: "Core Capacities Passive Device", description: "Master kapasitas core perangkat pasif (OTB, ODC, JC)", resource: "deviceCoreCapacities", group: "master" },
  { slug: "master-splitter-profiles", label: "Splitter Profiles", description: "Master rasio splitter", resource: "splitterProfiles", group: "master" },
  { slug: "master-provinces", label: "Provinces", description: "Master provinsi", resource: "provinces", group: "master" },
  { slug: "master-cities", label: "Cities", description: "Master kota/kabupaten", resource: "cities", group: "master" },
];

export const ASSET_DATA_CATEGORIES = DATA_CATEGORIES.filter((item) => item.group !== "master");
export const MASTER_DATA_CATEGORIES = DATA_CATEGORIES.filter((item) => item.group === "master");

const RESERVED_ASSET_SLUGS = new Set(["pop", "pole", "customer", "projects"]);
const dynamicDeviceCategoryCache = new Map<string, DataCategory>();

export function deviceTypeKeyToSlug(key: string) {
  const normalized = key.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return normalized || "olt";
}

export function slugToDeviceTypeKey(slug: string) {
  return slug.trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "").toUpperCase();
}

export function getCategoryBySlug(slug: string) {
  const found = DATA_CATEGORIES.find((item) => item.slug === slug);
  if (found) return found;

  // Fallback for dynamic device types stored in device_type_catalog.
  // Example: `xgspon` => device_type_key `XGSPON`
  if (!slug.startsWith("master-") && !RESERVED_ASSET_SLUGS.has(slug)) {
    const cached = dynamicDeviceCategoryCache.get(slug);
    if (cached) return cached;

    const normalized = slugToDeviceTypeKey(slug);
    if (normalized) {
      const label = normalized
        .split("_")
        .filter(Boolean)
        .map((part) => (part.length <= 3 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1).toLowerCase()))
        .join(" ");
      const category = {
        slug,
        label: label || slug.toUpperCase(),
        description: "Dynamic device type",
        resource: "devices",
        deviceTypeKey: normalized.toUpperCase(),
        group: "asset",
      } as DataCategory;

      dynamicDeviceCategoryCache.set(slug, category);
      return category;
    }
  }

  return null;
}

export function buildCategoryApiPath(
  category: DataCategory,
  options?: {
    page?: number;
    limit?: number;
    q?: string;
    regionScopeId?: string;
    popId?: string;
    projectId?: string;
    ids?: string[];
    validationStatus?: string;
    status?: string;
    serviceType?: string;
  },
) {
  const query = new URLSearchParams();
  query.set("page", String(options?.page ?? 1));
  query.set("limit", String(options?.limit ?? 20));

  if (options?.q?.trim()) query.set("q", options.q.trim());
  if (options?.regionScopeId) query.set("region_id", options.regionScopeId);
  if (options?.popId) query.set("pop_id", options.popId);
  if (options?.projectId) query.set("project_id", options.projectId);
  if (category.deviceTypeKey) query.set("device_type_key", category.deviceTypeKey);
  if (options?.ids?.length) query.set("ids", options.ids.join(","));
  if (options?.validationStatus && options.validationStatus !== "__all") query.set("validation_status", options.validationStatus);
  if (options?.status && options.status !== "__all") query.set("status", options.status);
  if (options?.serviceType && options.serviceType !== "__all") query.set("service_type", options.serviceType);

  return `/${category.resource}?${query.toString()}`;
}

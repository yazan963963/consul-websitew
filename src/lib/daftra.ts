import "server-only";

// This is the Production host used by the successful Daftra documentation request.
const ORIGIN = "https://almahmadibags.daftara.com";
type RecordData = Record<string, unknown>;

export function daftraConfigured() {
  return Boolean(process.env.DAFTRA_API_KEY?.trim());
}

function record(value: unknown): RecordData {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("shape");
  return value as RecordData;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("shape");
  return value;
}

function string(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function identifier(value: unknown): string {
  const id = string(value);
  if (!/^[1-9][0-9]{0,15}$/.test(id)) throw new Error("shape");
  return id;
}

async function read(path: "/api2/products.json" | "/api2/stores.json" | "/api2/reports/warehouse_stock_balance", params: Record<string, string>) {
  const key = process.env.DAFTRA_API_KEY?.trim();
  if (!key) throw new Error("missing_key");
  const url = new URL(path, ORIGIN);
  url.search = new URLSearchParams(params).toString();
  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET", headers: { apikey: key, Accept: "application/json" },
      redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12_000),
    });
  } catch (error) {
    throw new Error(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "connection");
  }
  if (!response.ok) throw new Error("http_" + response.status);
  const payload = record(await response.json().catch(() => null));
  if (payload.code != null && string(payload.code) !== "200") throw new Error("shape");
  return payload;
}

export async function daftraProducts(page: number, limit = 25, search = "", includeImages = true) {
  const response = await read("/api2/products.json", {
    page: String(page), limit: String(limit), ...(includeImages ? { with_images: "1" } : {}), ...(search ? { keywords: search } : {}),
  });
  const pagination = record(response.pagination);
  const items = list(response.data).map(entry => {
    const row = record(entry);
    const product = record(row.Product);
    const master = row.ProductMasterImage;
    const rawImage = master && typeof master === "object" && !Array.isArray(master) ? string((master as RecordData).file_full_path) : "";
    let image = "";
    try {
      const url = new URL(rawImage);
      if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
        url.hostname === "daftra-clients-data.s3.us-east-2.amazonaws.com" && url.pathname.startsWith("/files/")) image = url.href;
    } catch { /* Not a supported product image. */ }
    return { id: identifier(product.id), name: string(product.name), sku: string(product.product_code), barcode: string(product.barcode), image };
  });
  return {
    items, next: Boolean(pagination.next),
    total: Number.isSafeInteger(Number(pagination.total_results)) && pagination.total_results != null
      ? Number(pagination.total_results) : null,
  };
}

export async function daftraStores() {
  const stores = new Map<string, { id: string; name: string }>();
  for (let page = 1; page <= 30; page++) {
    const response = await read("/api2/stores.json", { page: String(page), limit: "100" });
    for (const row of list(response.data)) {
      const store = record(record(row).Store);
      if (string(store.active) === "0") continue;
      const id = identifier(store.id);
      stores.set(id, { id, name: string(store.name) || id });
    }
    if (!record(response.pagination).next) return [...stores.values()];
  }
  throw new Error("page_limit");
}

export async function daftraStock(storeId: string) {
  const id = identifier(storeId);
  let response;
  try {
    response = await read("/api2/reports/warehouse_stock_balance", { warehouse_id: id });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "http_400") throw error;
    response = await read("/api2/reports/warehouse_stock_balance", { "warehouse_id[]": id });
  }
  const { data } = response;
  const stock = record(data);
  const columns = list(stock.columns).map(record);
  const available = "warehouse_" + id + "_available";
  const key = [available, `warehouse_${id}_on_hand`, `warehouse_${id}`].find(k => columns.some(c => c.key === k));
  if (!key) throw new Error("warehouse_column");
  const balances = new Map<string, { quantity: number | null; unit: string }>();
  for (const item of list(stock.rows)) {
    const row = record(item), productId = identifier(row.product_id);
    if (balances.has(productId)) throw new Error("shape");
    const raw = row[key];
    const n = (typeof raw === "number" || typeof raw === "string" && /^-?\d+(\.\d+)?$/.test(raw)) ? Number(raw) : NaN;
    balances.set(productId, { quantity: raw === null ? 0 : Number.isFinite(n) && Math.abs(n) <= 100_000_000 ? n : null, unit: string(row.unit) });
  }
  return { balances, available: key === available };
}

export async function daftraItemIds(field: "product_code" | "barcode", value: string) {
  const response = await read("/api2/products.json", { page: "1", limit: "25", [field]: value });
  const rows = list(response.data);
  const pagination = response.pagination == null && !rows.length ? null : record(response.pagination);
  // If results are truncated or the search parameter was ignored, don't guess.
  if (pagination?.next || Number(pagination?.total_results) > rows.length) return null;
  const normalize = (input: string) => field === "product_code" ? input.toUpperCase() : input;
  const ids = new Set<string>();
  for (const row of rows) {
    const product = record(record(row).Product);
    if (normalize(string(product[field])) === normalize(value)) ids.add(identifier(product.id));
  }
  return ids;
}

export function daftraError(error: unknown, ar: boolean) {
  switch (error instanceof Error ? error.message : "") {
    case "missing_key": return ar ? "مفتاح دفترة غير متاح في هذا النشر." : "The Daftra key is not configured in this deployment.";
    case "http_401": case "http_403": return ar ? "دفترة رفضت الوصول. راجع صلاحيات المفتاح للأصناف والمستودعات وتقارير المخزون." : "Daftra denied access. Check product, warehouse and stock-report permissions.";
    case "warehouse_column": return ar ? "دفترة ما رجّعت عمود رصيد لهذا المستودع." : "Daftra returned no balance column for this warehouse.";
    case "http_429": return ar ? "تم بلوغ حد طلبات دفترة. حاول لاحقاً." : "Daftra rate limit reached. Try again later.";
    case "timeout": return ar ? "دفترة لم تردّ ضمن المهلة." : "Daftra did not respond before the timeout.";
    case "connection": return ar ? "تعذّر الاتصال بدفترة." : "Unable to connect to Daftra.";
    case "shape": return ar ? "دفترة رجّعت بيانات بشكل غير متوقع." : "Daftra returned an unexpected response.";
    default: return ar ? "تعذّر جلب البيانات من دفترة. لم تتغيّر بيانات الموقع." : "Unable to read Daftra data. Website data was not changed.";
  }
}

import { createClient } from "@supabase/supabase-js";
import legacyImport from "../src/lib/legacy-import.json" with { type: "json" };

const palettes = {
  hard: ["أسود", "رمادي داكن", "فضي", "كحلي", "روز غولد", "أزرق سماوي"],
  textile: ["أسود", "كحلي", "رمادي", "زيتي", "بني", "عنابي"],
  leather: ["أسود", "بني", "جملي", "كحلي", "عنابي"],
  bags: ["أسود", "كحلي", "رمادي", "بيج", "وردي", "زيتي"],
  mixed: ["أسود", "رمادي داكن", "فضي", "كحلي", "بيج", "روز غولد"],
};

const colorCodes = {
  "أسود": "BLK", "رمادي داكن": "DGY", "رمادي": "GRY", "فضي": "SLV",
  "كحلي": "NVY", "روز غولد": "RGL", "أزرق سماوي": "LBL", "زيتي": "OLV",
  "بني": "BRN", "عنابي": "BRG", "جملي": "CML", "بيج": "BEG", "وردي": "PNK",
};

function hash(value) {
  let result = 2166136261;
  for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  return result >>> 0;
}

function paletteFor(section) {
  const value = `${section.slug} ${section.nameAr} ${section.nameEn}`.toLowerCase();
  if (/leather|جلد/.test(value)) return palettes.leather;
  if (/eva|baigou|textile|قماش/.test(value)) return palettes.textile;
  if (/back|hand|wheel-bag|حقي|بيك|برميل/.test(value)) return palettes.bags;
  if (/pc-|aluminium|aluminum|absfiber|hard|فايبر/.test(value)) return palettes.hard;
  return palettes.mixed;
}

function quantityFor(section, colorIndex) {
  // Every catalog contains sold-out, limited and readily available variants.
  if (colorIndex === 0) return 0;
  if (colorIndex === 1) return 1 + (hash(`${section.id}:limited`) % 5);
  return 12 + (hash(`${section.id}:${colorIndex}`) % 49);
}

function inventoryFor(section, warehouseId) {
  return paletteFor(section).map((color, index) => {
    const code = colorCodes[color] ?? `C${index + 1}`;
    const numeric = String(hash(`${section.id}:${code}`) % 10_000_000_000_000).padStart(13, "0");
    return {
      color,
      sku: `${section.warehouseSlug.toUpperCase()}-${section.slug.toUpperCase()}-${code}`,
      barcode: numeric,
      quantities: { [warehouseId]: quantityFor(section, index) },
    };
  });
}

function serializeInventory(section, warehouseId) {
  const modelCode = `${section.warehouseSlug}-${section.slug}`.toUpperCase();
  return [
    `@catalog::${JSON.stringify({ modelCode })}`,
    ...inventoryFor(section, warehouseId).map((item) => `@variant::${JSON.stringify(item)}`),
  ];
}

if (process.argv.includes("--sql")) {
  const rows = legacyImport.map((section, sortOrder) => ({
    slug: `${section.warehouseSlug}-${section.slug}`,
    name_ar: section.nameAr,
    name_en: section.nameEn,
    cover_url: section.images[0] ?? null,
    product_count: section.images.length,
    featured: sortOrder < 3,
    is_new: sortOrder < 6,
    best_seller: sortOrder >= 6 && sortOrder < 12,
    sort_order: 1000 + sortOrder,
    warehouse_slug: section.warehouseSlug,
    images: section.images,
    colors: serializeInventory(section, `warehouse:${section.warehouseSlug}`),
  }));
  const payload = JSON.stringify(rows);
  console.log(`begin;
create temporary table demo_catalogs on commit drop as
select * from jsonb_to_recordset($demo$${payload}$demo$::jsonb) as row(
  slug text, name_ar text, name_en text, cover_url text, product_count integer,
  featured boolean, is_new boolean, best_seller boolean, sort_order integer,
  warehouse_slug text, images jsonb, colors jsonb
);

insert into catalogs (slug, name_ar, name_en, category_id, cover_url, product_count, featured, is_new, best_seller, sort_order, updated_at, colors)
select d.slug, d.name_ar, d.name_en,
  (select id from categories where slug = 'travel' limit 1),
  d.cover_url, d.product_count, d.featured, d.is_new, d.best_seller, d.sort_order, now(),
  array(select jsonb_array_elements_text(d.colors))
from demo_catalogs d
on conflict (slug) do update set
  colors = excluded.colors,
  updated_at = excluded.updated_at;

delete from catalog_warehouses links
using catalogs c, demo_catalogs d
where links.catalog_id = c.id and c.slug = d.slug;

insert into catalog_warehouses (catalog_id, warehouse_id)
select c.id, w.id
from demo_catalogs d
join catalogs c on c.slug = d.slug
join warehouses w on w.slug = d.warehouse_slug;

insert into catalog_images (catalog_id, url, width, height, alt, sort_order)
select c.id, image.url, 1600, 900, d.name_en || ' ' || image.position, image.position - 1
from demo_catalogs d
join catalogs c on c.slug = d.slug
cross join lateral jsonb_array_elements_text(d.images) with ordinality as image(url, position)
where not exists (select 1 from catalog_images existing where existing.catalog_id = c.id);

-- Replace the temporary warehouse keys inside variant quantities with live UUIDs.
update catalogs c
set colors = array(
  select case
    when value like '@variant::%' then replace(value, 'warehouse:' || d.warehouse_slug, w.id::text)
    else value
  end
  from unnest(c.colors) value
)
from demo_catalogs d
join warehouses w on w.slug = d.warehouse_slug
where c.slug = d.slug;
select count(*) as catalogs_updated from catalogs c join demo_catalogs d on d.slug = c.slug;
commit;`);
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("Supabase environment variables are required.");

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const [{ data: warehouses, error: warehouseError }, { data: categories, error: categoryError }, { data: catalogs, error: catalogError }] = await Promise.all([
  supabase.from("warehouses").select("id, slug"),
  supabase.from("categories").select("id, slug"),
  supabase.from("catalogs").select("id, slug, category_id"),
]);
if (warehouseError) throw warehouseError;
if (categoryError) throw categoryError;
if (catalogError) throw catalogError;

const warehouseBySlug = new Map(warehouses.map((warehouse) => [warehouse.slug, warehouse.id]));
const existingBySlug = new Map(catalogs.map((catalog) => [catalog.slug, catalog]));
const travelCategoryId = categories.find((category) => category.slug === "travel")?.id ?? null;

let created = 0;
let updated = 0;
for (const [sortOrder, section] of legacyImport.entries()) {
  const slug = `${section.warehouseSlug}-${section.slug}`;
  const warehouseId = warehouseBySlug.get(section.warehouseSlug);
  if (!warehouseId) throw new Error(`Missing warehouse: ${section.warehouseSlug}`);
  const existing = existingBySlug.get(slug);
  let catalogId = existing?.id;

  if (existing) {
    const { error } = await supabase.from("catalogs").update({ colors: serializeInventory(section, warehouseId) }).eq("id", existing.id);
    if (error) throw error;
    updated += 1;
  } else {
    const { data, error } = await supabase.from("catalogs").insert({
      slug,
      name_ar: section.nameAr,
      name_en: section.nameEn,
      category_id: travelCategoryId,
      cover_url: section.images[0] ?? null,
      product_count: section.images.length,
      featured: sortOrder < 3,
      is_new: sortOrder < 6,
      best_seller: sortOrder >= 6 && sortOrder < 12,
      sort_order: 1000 + sortOrder,
      updated_at: new Date().toISOString(),
      colors: serializeInventory(section, warehouseId),
    }).select("id").single();
    if (error) throw error;
    catalogId = data.id;
    created += 1;

    if (section.images.length) {
      const { error: imageError } = await supabase.from("catalog_images").insert(section.images.map((imageUrl, imageIndex) => ({
        catalog_id: catalogId,
        url: imageUrl,
        width: 1600,
        height: 900,
        alt: `${section.nameEn} ${imageIndex + 1}`,
        sort_order: imageIndex,
      })));
      if (imageError) throw imageError;
    }
  }

  const { error: unlinkError } = await supabase.from("catalog_warehouses").delete().eq("catalog_id", catalogId);
  if (unlinkError) throw unlinkError;
  const { error: linkError } = await supabase.from("catalog_warehouses").insert({ catalog_id: catalogId, warehouse_id: warehouseId });
  if (linkError) throw linkError;
}

console.log(JSON.stringify({ catalogs: legacyImport.length, created, updated, status: "complete" }));

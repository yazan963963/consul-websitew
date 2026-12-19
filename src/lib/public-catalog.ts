import type { Catalog, CatalogInventoryItem } from "./types";

export interface PublicAvailability {
  color: string;
  availableByWarehouse: Record<string, boolean>;
}

export type PublicCatalog = Omit<Catalog, "inventory">;

export function catalogCover(catalog: Pick<Catalog, 'coverUrl'>): string {
  const cover = catalog.coverUrl.trim();
  if (cover.startsWith('/') && !cover.startsWith('//') && !cover.includes('\\')) return cover;
  try {
    const url = new URL(cover);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (['res.cloudinary.com', 'images.unsplash.com', 'picsum.photos'].includes(url.hostname) || /^[^.]+\.supabase\.co$/.test(url.hostname))) return url.href;
  } catch { /* Use a local fallback for empty or malformed URLs. */ }
  return '/brand/consul-logo-transparent.png';
}

// Explicitly select public fields; never serialize private inventory to a client.
export function toPublicCatalog(catalog: Catalog): PublicCatalog {
  return {
    id: catalog.id, slug: catalog.slug, nameAr: catalog.nameAr, nameEn: catalog.nameEn,
    modelCode: catalog.modelCode, category: catalog.category, coverUrl: catalogCover(catalog),
    images: catalog.images, productCount: catalog.productCount, updatedAt: catalog.updatedAt,
    featured: catalog.featured, isNew: catalog.isNew, bestSeller: catalog.bestSeller,
    sortOrder: catalog.sortOrder, pdfUrl: catalog.pdfUrl,
    warehouseIds: catalog.warehouseIds, colors: catalog.colors,
  };
}

export function toPublicAvailability(inventory: CatalogInventoryItem[], warehouseIds: string[]): PublicAvailability[] {
  return inventory.filter(item => item.color).map(item => ({
    color: item.color,
    availableByWarehouse: Object.fromEntries(warehouseIds.map(id => [id, Number(item.quantities[id]) > 0])),
  }));
}

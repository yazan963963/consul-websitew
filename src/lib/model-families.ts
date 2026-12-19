import type { Product } from './products';

export function importedModel(p: Product) {
  if (!isImported(p)) return null;
  const name = (p.name_en || p.name_ar).normalize('NFKC').trim();
  // Require an explicit leading model code, not a matching photo or a partial name.
  const match = /^([a-z0-9]{1,8}(?:-[a-z0-9]{1,8})?)(?:\s*[-:#]\s*|\s+)(.+)$/iu.exec(name);
  if (!match || !/\d/.test(match[1]) || /^\d{1,2}$/.test(match[1]) || /^(?:\d+pcs?|\d+in|\d+dw|\d+sw)$/i.test(match[1])) return null;
  return { code: match[1].toUpperCase(), option: match[2].trim() };
}

function isImported(p: Product) {
  return /^DF-\d+$/.test(p.model_code) && p.inventory.length === 1 && Boolean(p.inventory[0].daftra);
}

export function daftraVariantIdentities(variant: Product['inventory'][number]) {
  if (!variant.daftra) return [];
  return [`source:${variant.daftra.itemId}`, ...[variant.sku, variant.barcode].map(s => s.trim().toUpperCase()).filter(Boolean).map(s => `code:${s}`)];
}

export function modelFamilies(products: Product[]) {
  const groups = new Map<string, { model: string | null; products: Product[] }>();
  const seen = new Set<string>();
  for (const p of products) {
    const imported = importedModel(p);
    if (isImported(p)) {
      const identities = daftraVariantIdentities(p.inventory[0]);
      if (identities.some(key => seen.has(key))) continue;
      identities.forEach(key => seen.add(key));
    }
    const key = imported ? `${p.catalog_id}:${imported.code}` : p.id;
    if (!groups.has(key)) groups.set(key, { model: imported?.code ?? null, products: [] });
    groups.get(key)!.products.push(p);
  }
  return [...groups.values()];
}

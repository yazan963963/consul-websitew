import type { Product } from './products';

export function importedModel(p: Product) {
  if (!isImported(p)) return null;
  for (const raw of [p.name_en, p.name_ar]) {
    const name = raw.normalize('NFKC').replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, ' ').trim();
    const barrel = barrelSize(name);
    if (barrel) return { code: 'WB', option: `برميل مقاس ${barrel}` };
    const leading = /^([a-z0-9]{1,8}(?:-[a-z0-9]{1,8})?)(?:\s*[-:#]\s*|\s+)(.+)$/iu.exec(name);
    if (leading && /\d/.test(leading[1]) && !/^\d{1,2}$/.test(leading[1]) && !/^\d+(?:pcs?|in|dw|sw)$/i.test(leading[1])) {
      return { code: displayCode(leading[1]), option: leading[2].trim() };
    }
    // Arabic descriptions often precede the code. Accept one unambiguous model
    // token; bare numbers in size lists are not model identifiers.
    if (!/^\p{Script=Arabic}/u.test(name)) continue;
    const embedded = [...name.matchAll(/(?:^|[^a-z0-9/\-])([a-z][a-z0-9]{0,4}\s*-\s*\d{1,6}[a-z]?|[a-z]{1,6}\d{2,6}[a-z]?)(?![a-z0-9/\-])/giu)];
    if (embedded.length === 1) {
      const [full, code] = embedded[0];
      const option = name.slice(embedded[0].index + full.length).replace(/^[\s:#-]+/, '');
      return { code: displayCode(code), option: option || name };
    }
    if (!embedded.length) {
      // Numeric model identifiers are safe here only when followed by an
      // explicit color, and not when they are part of a size list.
      const numeric = [...name.matchAll(/\s(\d{3,8}(?:-\d{1,5})?)\s+((?:black|blue|brown|coffee|grey|gray|green|pink|purple|red|silver|white|beige|gold|dark|light|navy|rose|champagne|أسود|اسود|أزرق|ازرق|بني|رمادي|وردي|فضي|ذهبي)\b.*)$/giu)];
      if (numeric.length === 1) return { code: numeric[0][1], option: numeric[0][2] };
    }
  }
  return null;
}

const displayCode = (code: string) => code.toUpperCase().replace(/\s+/g, '');
const canonicalCode = (code: string) => displayCode(code).replace(/^([A-Z]+)-(?=\d)/, '$1');
function barrelSize(name: string) {
  const match = /^برميل مقاس\s+(?:(\d{2})\s*-\s*)?WB\s+(\d{2})$/iu.exec(name);
  return match && (!match[1] || match[1] === match[2]) ? match[2] : null;
}

// Cross-category matches must agree on the complete family name after
// removing one explicitly identified size, not merely share a model code.
function sizedFamily(p: Product, code: string) {
  const name = (p.name_en || p.name_ar).normalize('NFKC').replace(/\s+/g, ' ').trim();
  const barrel = barrelSize(name);
  if (barrel) return { key: 'WB:برميل مقاس', size: barrel };
  const sizes = [...name.matchAll(/(?:^|\s)(\d{2})(?:\s*(?:["″]|''))(?=$|\s)/g)];
  const arabic = /^علاقي ممتاز\s+(\d{2})\s+Q-\d{2}$/iu.exec(name);
  if (sizes.length !== 1 && !arabic) return null;
  const size = arabic?.[1] ?? sizes[0][1];
  const title = arabic ? 'علاقي ممتاز' : name.replace(sizes[0][0], ' ').replace(/\s+/g, ' ').trim();
  return { key: `${canonicalCode(code)}:${title.toUpperCase()}`, size };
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
  const sizes = new Map<string, Set<string>>();
  for (const p of products) {
    const model = importedModel(p);
    const sized = model && sizedFamily(p, model.code);
    if (!sized) continue;
    if (!sizes.has(sized.key)) sizes.set(sized.key, new Set());
    sizes.get(sized.key)!.add(sized.size);
  }
  for (const p of products) {
    const imported = importedModel(p);
    if (isImported(p)) {
      const identities = daftraVariantIdentities(p.inventory[0]);
      if (identities.some(key => seen.has(key))) continue;
      identities.forEach(key => seen.add(key));
    }
    const sized = imported && sizedFamily(p, imported.code);
    const key = sized && (sizes.get(sized.key)?.size ?? 0) > 1 ? `sizes:${sized.key}`
      : imported ? `${p.catalog_id}:${canonicalCode(imported.code)}` : p.id;
    if (!groups.has(key)) groups.set(key, { model: imported?.code ?? null, products: [] });
    groups.get(key)!.products.push(p);
  }
  return [...groups.values()];
}

export function catalogModelFamilies(products: Product[], catalogId: string) {
  return modelFamilies(products).filter(family => family.products.some(product => product.catalog_id === catalogId));
}

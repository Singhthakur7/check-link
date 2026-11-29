import type { Category, Product, ProductSpec, ProductVariant, SubCategoryMeta } from '../types';
import { slugify } from './format';

export interface RawJsonProduct {
  id?: string | number;
  sku?: string;
  hsn?: string | number;
  parentCategory?: string;
  category?: string;
  name?: string;
  slug?: string;
  description?: string;
  regularPrice?: number | string;
  sellingPrice?: number | string;
  basePrice?: number | string;
  gst?: number | string;
  stock?: number | string;
  variants?: string | ProductVariant[];
  variantStock?: Record<string, number | string>;
  rating?: number | string;
  reviewCount?: number | string;
  tags?: string | string[];
  images?: string[];
  // Optional existing Product fields for backwards compatibility
  price?: number | string;
  salePrice?: number | string;
  brand?: string;
  categoryId?: string;
  categoryName?: string;
  shortDescription?: string;
  highlights?: string[];
  specifications?: ProductSpec[];
}

export function formatCategoryLabel(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\s+/g, ' ');
  if (!cleaned) return 'General';
  const ACRONYMS = new Set(['TWS', 'LED', 'USB', 'FHD', 'HD', 'ANC', 'CCTV', 'OTG', 'BT', 'PC', 'TV', 'AC', 'DC', 'AUX', 'HDMI', 'RGB', 'PD', 'QC']);
  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (word === '/' || word === '&' || word === '-') return word;
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      if (word.length <= 4 && word === upper && /[A-Z]/.test(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function cleanRawTextArtifacts(input: string): string {
  if (!input) return '';
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;|&mdash;/g, '–')
    .replace(/\\([[\].,\-+()*!_:&/#~\\])/g, '$1')
    .replace(/\uFFFD+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripHtmlAndMarkdown(input: string): string {
  if (!input) return '';
  return cleanRawTextArtifacts(
    input
      .replace(/<[^>]+>/g, ' ')
      .replace(/\|[^\n]+\|/g, ' ')
      .replace(/^[#*\->+\s]+/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
  );
}

function extractHighlightsFromDescription(description: string): string[] {
  if (!description) return [];
  const highlights: string[] = [];

  // Extract <li>...</li> items first
  const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let match: RegExpExecArray | null = liRegex.exec(description);
  while (match && highlights.length < 6) {
    const text = stripHtmlAndMarkdown(match[1]);
    if (text.length > 4) {
      highlights.push(text);
    }
    match = liRegex.exec(description);
  }

  if (highlights.length > 0) return highlights;

  // Extract Markdown bullet lines (* or -) including inline "* [" patterns
  const normalizedDesc = description.replace(/\s*\*\s+(?=\[|[A-Z])/g, '\n* ');
  const lines = normalizedDesc.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[*-]\s+/.test(trimmed)) {
      const cleaned = stripHtmlAndMarkdown(trimmed.replace(/^[*-]\s+/, ''));
      if (cleaned.length > 4) {
        highlights.push(cleaned);
      }
      if (highlights.length >= 6) break;
    }
  }

  return highlights;
}

export function normalizeRawJsonProduct(raw: RawJsonProduct, index: number): Product {
  const id = String(raw.id || `prod_${index}`).trim();
  const name = cleanRawTextArtifacts(String(raw.name || 'Zeenkart Product'));
  const rawSlug = String(raw.slug || '').trim();
  const slug = rawSlug || `${slugify(name)}-${id.slice(-6)}` || id;

  const rawParentCat = String(raw.parentCategory || raw.categoryName || raw.category || 'General')
    .trim()
    .replace(/\s+/g, ' ');
  const rawSubCat = String(raw.category || raw.categoryName || raw.parentCategory || 'General')
    .trim()
    .replace(/\s+/g, ' ');

  const parentCategory = formatCategoryLabel(rawParentCat);
  const category = formatCategoryLabel(rawSubCat);
  const categoryId = slugify(parentCategory.toLowerCase()) || 'general';

  const sellingPriceNum = Number(raw.sellingPrice ?? raw.salePrice ?? raw.regularPrice ?? raw.price ?? 0);
  const regularPriceNum = Number(raw.regularPrice ?? raw.price ?? raw.sellingPrice ?? raw.salePrice ?? 0);

  const sellingPrice = Number.isFinite(sellingPriceNum) && sellingPriceNum > 0 ? sellingPriceNum : 0;
  const regularPrice =
    Number.isFinite(regularPriceNum) && regularPriceNum >= sellingPrice
      ? regularPriceNum
      : sellingPrice;

  const basePriceNum = raw.basePrice !== undefined && raw.basePrice !== '' ? Number(raw.basePrice) : undefined;
  const gstNum = raw.gst !== undefined && raw.gst !== '' ? Number(raw.gst) : undefined;
  const hsn = raw.hsn !== undefined && raw.hsn !== null ? String(raw.hsn).trim() : '';

  const stockNum = Number(raw.stock ?? 0);
  const totalStock = Number.isFinite(stockNum) && stockNum >= 0 ? Math.floor(stockNum) : 0;

  // Normalize variantStock and variants
  const variantStockMap: Record<string, number> = {};
  if (raw.variantStock && typeof raw.variantStock === 'object') {
    for (const [k, v] of Object.entries(raw.variantStock)) {
      const cleanKey = k.trim();
      if (cleanKey) {
        const count = Number(v);
        variantStockMap[cleanKey] = Number.isFinite(count) && count >= 0 ? Math.floor(count) : totalStock;
      }
    }
  }

  const rawVariantsString =
    typeof raw.variants === 'string'
      ? raw.variants.trim()
      : '';

  if (Object.keys(variantStockMap).length === 0 && rawVariantsString) {
    const parts = rawVariantsString
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      variantStockMap[part] = totalStock;
    }
  }

  let normalizedVariants: ProductVariant[] = [];
  if (Array.isArray(raw.variants) && raw.variants.length > 0) {
    normalizedVariants = raw.variants;
  } else if (Object.keys(variantStockMap).length > 0) {
    normalizedVariants = Object.entries(variantStockMap).map(([vName, vStock], vIdx) => {
      const displayVariantName =
        vName.charAt(0).toUpperCase() + vName.slice(1);
      return {
        id: `${id}_var_${slugify(vName) || vIdx}`,
        name: displayVariantName,
        optionType: 'Variant / Color',
        price: regularPrice,
        salePrice: sellingPrice,
        sku: raw.sku ? `${raw.sku}-${displayVariantName.toUpperCase()}` : `${id.slice(0, 6).toUpperCase()}-${displayVariantName.toUpperCase()}`,
        stock: vStock,
      };
    });
  }

  const tagsStr = Array.isArray(raw.tags)
    ? raw.tags.join(', ')
    : String(raw.tags || '').trim();

  // Derive brand from raw.brand, first tag, or first word of product title
  const firstTag = tagsStr.split(',')[0]?.trim();
  const firstWord = name.split(/\s+/)[0]?.trim();
  const brand = String(raw.brand || firstTag || firstWord || 'Zeenkart').trim();

  const sku =
    String(raw.sku || '').trim() ||
    (hsn ? `HSN-${hsn}` : `ZK-${id.slice(0, 8).toUpperCase()}`);

  const images = Array.isArray(raw.images)
    ? raw.images.map((img) => String(img || '').trim()).filter(Boolean)
    : [];

  const description = String(raw.description || '').trim();
  const plainExcerpt = stripHtmlAndMarkdown(description);
  const shortDescription =
    raw.shortDescription ||
    (plainExcerpt.length > 160 ? `${plainExcerpt.slice(0, 157)}...` : plainExcerpt) ||
    name;

  const highlights =
    Array.isArray(raw.highlights) && raw.highlights.length > 0
      ? raw.highlights
      : extractHighlightsFromDescription(description);

  const specs: ProductSpec[] = Array.isArray(raw.specifications) ? [...raw.specifications] : [];
  if (parentCategory) specs.push({ label: 'Parent Category', value: parentCategory });
  if (category) specs.push({ label: 'Sub-Category', value: category });
  if (Object.keys(variantStockMap).length > 0) {
    specs.push({
      label: 'Available Variants',
      value: Object.keys(variantStockMap)
        .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
        .join(', '),
    });
  }
  if (hsn) specs.push({ label: 'HSN Code', value: hsn });
  if (gstNum !== undefined && Number.isFinite(gstNum)) {
    specs.push({ label: 'GST', value: `${gstNum}%` });
  }

  const ratingNum = raw.rating !== undefined && raw.rating !== null ? Number(raw.rating) : undefined;
  const rating = ratingNum !== undefined && Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum : undefined;
  const reviewCountNum = raw.reviewCount !== undefined && raw.reviewCount !== null ? Number(raw.reviewCount) : 0;
  const reviewCount = Number.isFinite(reviewCountNum) && reviewCountNum >= 0 ? Math.floor(reviewCountNum) : 0;

  return {
    id,
    name,
    slug,
    sku,
    brand,
    categoryId,
    categoryName: category,
    parentCategory,
    category,
    hsn: hsn || undefined,
    gst: gstNum,
    basePrice: basePriceNum,
    regularPrice,
    sellingPrice,
    tags: tagsStr,
    rawVariants: rawVariantsString || Object.keys(variantStockMap).join(', '),
    variantStock: Object.keys(variantStockMap).length > 0 ? variantStockMap : undefined,
    shortDescription,
    description,
    price: regularPrice,
    salePrice: sellingPrice,
    stock: totalStock,
    images,
    variants: normalizedVariants,
    specifications: specs,
    highlights,
    status: 'published',
    featured: index < 16 || (rating !== undefined && rating >= 4.5),
    bestseller: reviewCount >= 30 || index < 12,
    trending: index % 3 === 0,
    newArrival: index % 4 === 0,
    rating,
    reviewCount,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function buildDynamicCategoriesFromProducts(products: Product[]): Category[] {
  const parentMap = new Map<
    string,
    {
      id: string;
      name: string;
      slug: string;
      image: string;
      count: number;
      subMap: Map<string, { name: string; slug: string; count: number; image?: string }>;
    }
  >();

  for (const p of products) {
    const rawParent = String(p.parentCategory || p.categoryName || 'General')
      .trim()
      .replace(/\s+/g, ' ');
    if (!rawParent) continue;
    const parentSlug = slugify(rawParent.toLowerCase()) || 'general';
    const parentName = formatCategoryLabel(rawParent.toLowerCase());

    const rawSub = String(p.category || p.categoryName || parentName)
      .trim()
      .replace(/\s+/g, ' ');
    const subSlug = slugify(rawSub.toLowerCase()) || parentSlug;
    const subName = formatCategoryLabel(rawSub.toLowerCase());
    const firstImage = (p.images?.[0] || '').trim();

    let entry = parentMap.get(parentSlug);
    if (!entry) {
      entry = {
        id: parentSlug,
        name: parentName,
        slug: parentSlug,
        image: firstImage,
        count: 0,
        subMap: new Map(),
      };
      parentMap.set(parentSlug, entry);
    }

    entry.count += 1;
    if (!entry.image && firstImage) {
      entry.image = firstImage;
    }

    const subEntry = entry.subMap.get(subSlug);
    if (!subEntry) {
      entry.subMap.set(subSlug, {
        name: subName,
        slug: subSlug,
        count: 1,
        image: firstImage,
      });
    } else {
      subEntry.count += 1;
      if (!subEntry.image && firstImage) {
        subEntry.image = firstImage;
      }
    }
  }

  return Array.from(parentMap.values())
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((entry, idx) => {
      const subCategories: SubCategoryMeta[] = Array.from(entry.subMap.values())
        .filter((s) => s.count > 0)
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      return {
        id: entry.id,
        name: entry.name,
        slug: entry.slug,
        description: `${entry.count} products across ${subCategories.length} sub-categories in ${entry.name}`,
        image: entry.image,
        order: idx + 1,
        visible: true,
        productCount: entry.count,
        subCategories,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
}

let cachedCatalogPromise: Promise<Product[]> | null = null;

export async function fetchAllProductsCatalog(forceRefresh = false): Promise<Product[]> {
  if (!forceRefresh && cachedCatalogPromise) {
    return cachedCatalogPromise;
  }

  cachedCatalogPromise = (async () => {
    const response = await fetch('/all_products.json', {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch /all_products.json (HTTP ${response.status})`);
    }
    const rawData = await response.json();
    const list: RawJsonProduct[] = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.products)
      ? rawData.products
      : [];

    return list.map((item, idx) => normalizeRawJsonProduct(item, idx));
  })();

  try {
    return await cachedCatalogPromise;
  } catch (err) {
    cachedCatalogPromise = null;
    throw err;
  }
}

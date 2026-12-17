import { CategoryResponse, ColorResponse, ProductResponse } from '../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../dto/response/Catalog/VariantResponse';
import { FieldError } from '../dto/response/FieldError';
import { NormalizedApiError } from '../service/SystemService/api-error.service';

export interface UiErrorState {
  title: string;
  message: string;
  fieldErrors: FieldError[];
}

export function emptyUiError(): UiErrorState {
  return { title: '', message: '', fieldErrors: [] };
}

export function toUiError(normalized: NormalizedApiError): UiErrorState {
  return {
    title: normalized.title,
    message: normalized.message,
    fieldErrors: normalized.fieldErrors
  };
}

export function formatVnd(amount: number | null | undefined): string {
  return new Intl.NumberFormat('vi-VN').format(amount ?? 0) + ' ₫';
}

/**
 * Pure utility functions shared across Catalog and CatalogVariants modules.
 */
export function normalizeLookup(value: string | null | undefined): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanAliasDisplay(value: string | null | undefined): string {
  return (value || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function deduplicateAliases(rawAliases: readonly string[] | null | undefined): string[] {
  if (!rawAliases || rawAliases.length === 0) {
    return [];
  }
  const uniqueByLookup = new Map<string, string>();
  for (const raw of rawAliases) {
    const cleaned = cleanAliasDisplay(raw);
    const key = normalizeLookup(cleaned);
    if (key && !uniqueByLookup.has(key)) {
      uniqueByLookup.set(key, cleaned);
    }
  }
  return Array.from(uniqueByLookup.values());
}

export function parseAliasTokens(rawText: string | null | undefined): string[] {
  if (!rawText || !rawText.trim()) {
    return [];
  }
  return deduplicateAliases(rawText.split(/[\n,;]+/));
}

export function hasAlias(aliases: readonly string[], candidate: string): boolean {
  const targetKey = normalizeLookup(candidate);
  if (!targetKey) {
    return false;
  }
  return aliases.some((item) => normalizeLookup(item) === targetKey);
}

export function collectCategorySuggestedAliases(
  categoryCode: string | null | undefined,
  categories: readonly CategoryResponse[],
  products: readonly ProductResponse[]
): string[] {
  const targetCategory = (categoryCode || '').trim().toUpperCase();
  if (!targetCategory) {
    return [];
  }

  const collected: string[] = [];
  const matchedCategory = categories.find(
    (cat) => (cat.category_code || '').trim().toUpperCase() === targetCategory
  );
  if (matchedCategory?.aliases?.length) {
    collected.push(...matchedCategory.aliases);
  }

  for (const product of products) {
    if ((product.category_code || '').trim().toUpperCase() === targetCategory && product.aliases?.length) {
      collected.push(...product.aliases);
    }
  }

  return deduplicateAliases(collected);
}

export function computeNextProductSku(
  categoryCode: string | null | undefined,
  products: readonly ProductResponse[]
): string {
  const normalizedCat = (categoryCode || '').trim().toUpperCase();
  if (!normalizedCat) {
    return '';
  }

  const prefix = normalizedCat.startsWith('CAT-') && normalizedCat.length > 4
    ? normalizedCat.substring(4)
    : normalizedCat;
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(`^${escapedPrefix}-(\\d+)$`, 'i');

  let maxNumber = 0;
  for (const product of products) {
    const sku = (product.sku || '').trim();
    const match = matcher.exec(sku);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }

  const nextNum = String(maxNumber + 1).padStart(2, '0');
  return `${prefix}-${nextNum}`;
}

export function buildVariantSku(
  productSku: string | null | undefined,
  colorCode: string | null | undefined,
  sizeCode: string | null | undefined
): string {
  return [productSku, colorCode, sizeCode]
    .map((part) => (part || '').trim())
    .filter((part) => part.length > 0)
    .join('-')
    .toUpperCase();
}

export function computeNextPostCode(
  productSku: string | null | undefined,
  existingPostCodes: readonly (string | null | undefined)[]
): string {
  const normalizedSku = (productSku || '').trim().toUpperCase();
  const prefix = normalizedSku ? `POST_${normalizedSku}` : 'POST';
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(`^${escapedPrefix}_(\\d+)$`, 'i');
  const existingSet = new Set(
    existingPostCodes.map((code) => (code || '').trim().toUpperCase()).filter((code) => code.length > 0)
  );

  let maxNumber = 0;
  for (const code of existingSet) {
    const match = matcher.exec(code);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }

  let nextNumber = maxNumber + 1;
  let candidate = `${prefix}_${String(nextNumber).padStart(2, '0')}`;
  while (existingSet.has(candidate)) {
    nextNumber++;
    candidate = `${prefix}_${String(nextNumber).padStart(2, '0')}`;
  }
  return candidate;
}

export function collectUniqueColorImages(
  variants: readonly { color_code?: string | null; image_url?: string | null; active?: boolean }[]
): string[] {
  const activeByColor = new Map<string, string>();
  const fallbackByColor = new Map<string, string>();

  for (const variant of variants) {
    const trimmedUrl = (variant.image_url || '').trim();
    if (!trimmedUrl) {
      continue;
    }
    const colorKey = (variant.color_code || trimmedUrl).trim().toUpperCase();
    if (variant.active) {
      if (!activeByColor.has(colorKey)) {
        activeByColor.set(colorKey, trimmedUrl);
      }
    } else if (!fallbackByColor.has(colorKey)) {
      fallbackByColor.set(colorKey, trimmedUrl);
    }
  }

  const uniqueUrls = new Set<string>(activeByColor.values());
  for (const [colorKey, url] of fallbackByColor.entries()) {
    if (!activeByColor.has(colorKey)) {
      uniqueUrls.add(url);
    }
  }
  return Array.from(uniqueUrls);
}

export function resolvePostImages(post: { image_url?: string | null; image_urls?: string[] } | null | undefined): string[] {
  if (!post) {
    return [];
  }
  if (post.image_urls && post.image_urls.length > 0) {
    return post.image_urls.filter((url) => Boolean(url && url.trim()));
  }
  return post.image_url?.trim() ? [post.image_url.trim()] : [];
}

export const DEFAULT_CATALOG_PAGE_SIZE = 5;
export const CATALOG_PAGE_SIZE_OPTIONS: number[] = [5, 6];

export interface PageState {
  page: number;
  pageSize: number;
}

export function createPageState(pageSize: number = DEFAULT_CATALOG_PAGE_SIZE): PageState {
  return { page: 0, pageSize };
}

export function computeTotalPages(totalItems: number, pageSize: number): number {
  if (totalItems <= 0 || pageSize <= 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

export function clampPage(page: number, totalItems: number, pageSize: number): number {
  if (totalItems <= 0 || pageSize <= 0) {
    return 0;
  }
  const maxPage = computeTotalPages(totalItems, pageSize) - 1;
  return Math.min(Math.max(0, page), maxPage);
}

export function paginateItems<T>(items: readonly T[], page: number, pageSize: number): T[] {
  if (!items || items.length === 0 || pageSize <= 0) {
    return [];
  }
  const safePage = clampPage(page, items.length, pageSize);
  const start = safePage * pageSize;
  return items.slice(start, start + pageSize);
}

const DEFAULT_COLOR_DISPLAY_MAP: Record<string, string> = {
  BLACK: 'Đen',
  WHITE: 'Trắng',
  BEIGE: 'Be',
  NAVY: 'Xanh navy',
  BLUE: 'Xanh dương',
  OLIVE: 'Xanh rêu',
  GRAY: 'Xám',
  BROWN: 'Nâu',
  PINK: 'Hồng',
  YELLOW: 'Vàng',
  MINT: 'Xanh mint'
};

export function resolveColorDisplayName(
  colorCode: string | null | undefined,
  colors: readonly ColorResponse[] = []
): string {
  const cleanCode = (colorCode || '').trim();
  if (!cleanCode) {
    return '';
  }
  const matched = colors.find((c) => c.code.toUpperCase() === cleanCode.toUpperCase());
  if (matched?.name) {
    return matched.name;
  }
  return DEFAULT_COLOR_DISPLAY_MAP[cleanCode.toUpperCase()] ?? cleanCode;
}

export function normalizeSizeToken(rawSize: string | null | undefined): string {
  const trimmed = (rawSize || '').trim().toUpperCase();
  if (!trimmed) {
    return '';
  }
  if (['FS', 'FREE', 'FREESIZE', 'FREE SIZE', 'FREE-SIZE'].includes(trimmed)) {
    return 'FREESIZE';
  }
  if (trimmed === '2XL') {
    return 'XXL';
  }
  return trimmed;
}

export function resolveColorCodeFromText(
  rawColor: string | null | undefined,
  colors: readonly ColorResponse[] = []
): { kind: 'NONE' | 'CANONICAL' | 'AMBIGUOUS' | 'UNMAPPED'; code: string | null; display: string | null } {
  const trimmed = (rawColor || '').trim();
  if (!trimmed) {
    return { kind: 'NONE', code: null, display: null };
  }
  const lookup = normalizeLookup(trimmed);

  const matchesColor = (color: ColorResponse): boolean => {
    if (color.code.toUpperCase() === trimmed.toUpperCase() || normalizeLookup(color.name) === lookup) {
      return true;
    }
    return (color.aliases || []).some((alias) => normalizeLookup(alias) === lookup);
  };

  for (const color of colors) {
    if (!color.ambiguous && matchesColor(color)) {
      return { kind: 'CANONICAL', code: color.code, display: color.name };
    }
  }
  for (const color of colors) {
    if (color.ambiguous && matchesColor(color)) {
      return { kind: 'AMBIGUOUS', code: color.code, display: trimmed };
    }
  }
  for (const [code, name] of Object.entries(DEFAULT_COLOR_DISPLAY_MAP)) {
    if (code === trimmed.toUpperCase() || normalizeLookup(name) === lookup) {
      return { kind: 'CANONICAL', code, display: name };
    }
  }
  return { kind: 'UNMAPPED', code: null, display: trimmed };
}

export function formatActiveVariantLabels(
  variants: readonly ProductVariantResponse[],
  colors: readonly ColorResponse[] = [],
  maxItems: number = 8
): string[] {
  const active = (variants || []).filter((v) => v.active);
  if (active.length === 0) {
    return [];
  }
  const sorted = [...active].sort((a, b) => {
    const aOut = (a.stock_quantity ?? 0) <= 0 ? 1 : 0;
    const bOut = (b.stock_quantity ?? 0) <= 0 ? 1 : 0;
    if (aOut !== bOut) {
      return aOut - bOut;
    }
    return (a.variant_sku || '').localeCompare(b.variant_sku || '');
  });
  return sorted.slice(0, maxItems).map((v) => {
    const colorName = resolveColorDisplayName(v.color_code, colors);
    const inStock = (v.stock_quantity ?? 0) > 0;
    return `${colorName} ${v.size_code}${inStock ? '' : ' (hết hàng)'}`;
  });
}

export function checkSelectionAgainstVariants(
  rawColor: string | null | undefined,
  rawSize: string | null | undefined,
  variants: readonly ProductVariantResponse[],
  colors: readonly ColorResponse[] = []
): { available: boolean; reason: string | null } {
  const activeVariants = (variants || []).filter((v) => v.active);
  if (activeVariants.length === 0) {
    return {
      available: false,
      reason: 'Sản phẩm hiện chưa có biến thể màu/size nào đang mở bán.'
    };
  }

  const colorRes = resolveColorCodeFromText(rawColor, colors);
  const cleanSize = (rawSize || '').trim();
  const normSize = normalizeSizeToken(cleanSize);

  if (colorRes.kind === 'UNMAPPED') {
    return {
      available: false,
      reason: `Mẫu áo hiện không có màu "${colorRes.display}" trong danh sách biến thể đang mở bán.`
    };
  }

  const knownCanonicalSizes = new Set(['S', 'M', 'L', 'XL', 'XXL', 'FREESIZE']);
  if (cleanSize && !knownCanonicalSizes.has(normSize) && normalizeLookup(cleanSize) !== 'mo ho') {
    return {
      available: false,
      reason: `Mẫu áo hiện không có size "${cleanSize}" trong danh sách biến thể đang mở bán.`
    };
  }

  if (colorRes.kind === 'CANONICAL' && normSize) {
    const matched = (variants || []).find(
      (v) =>
        v.color_code.toUpperCase() === colorRes.code!.toUpperCase() &&
        normalizeSizeToken(v.size_code) === normSize
    );
    if (!matched) {
      return {
        available: false,
        reason: `Mẫu áo không có phân loại màu ${colorRes.display} size ${normSize} trong danh sách biến thể.`
      };
    }
    if (!matched.active) {
      return {
        available: false,
        reason: `Phân loại ${matched.variant_sku} (màu ${colorRes.display} size ${normSize}) hiện đang tạm ngưng bán.`
      };
    }
    return { available: true, reason: null };
  }

  if (colorRes.kind === 'CANONICAL') {
    const hasColor = activeVariants.some(
      (v) => v.color_code.toUpperCase() === colorRes.code!.toUpperCase()
    );
    if (!hasColor) {
      return {
        available: false,
        reason: `Mẫu áo hiện không có màu ${colorRes.display} trong biến thể đang mở bán.`
      };
    }
  }

  if (normSize && knownCanonicalSizes.has(normSize)) {
    const hasSize = activeVariants.some((v) => normalizeSizeToken(v.size_code) === normSize);
    if (!hasSize) {
      return {
        available: false,
        reason: `Mẫu áo hiện không có size ${normSize} trong biến thể đang mở bán.`
      };
    }
  }

  return { available: true, reason: null };
}

export interface VariantLineResolution {
  matchedVariant: ProductVariantResponse | null;
  suggestedPriceVnd: number | null;
  outOfStock: boolean;
  stockWarning: string | null;
  available: boolean;
}

function resolveFallbackVariantPrice(variants: readonly ProductVariantResponse[]): number | null {
  const priced = (variants || []).filter((v) => (v.price_vnd ?? 0) > 0);
  if (priced.length === 0) {
    return null;
  }
  const activePriced = priced.filter((v) => v.active);
  const activeInStock = activePriced.filter((v) => (v.stock_quantity ?? 0) > 0);
  const pool = activeInStock.length > 0 ? activeInStock : activePriced.length > 0 ? activePriced : priced;
  return Math.min(...pool.map((v) => v.price_vnd));
}

export function resolveOrderLineVariantMatch(
  rawColor: string | null | undefined,
  rawSize: string | null | undefined,
  quantity: number | null | undefined,
  variants: readonly ProductVariantResponse[],
  colors: readonly ColorResponse[] = []
): VariantLineResolution {
  const fallbackPrice = resolveFallbackVariantPrice(variants);
  const activeVariants = (variants || []).filter((v) => v.active);
  if (activeVariants.length === 0) {
    return {
      matchedVariant: null,
      suggestedPriceVnd: fallbackPrice,
      outOfStock: true,
      stockWarning: 'Sản phẩm hiện chưa có biến thể màu/size nào đang mở bán.',
      available: false
    };
  }

  const check = checkSelectionAgainstVariants(rawColor, rawSize, variants, colors);
  if (!check.available) {
    return {
      matchedVariant: null,
      suggestedPriceVnd: fallbackPrice,
      outOfStock: true,
      stockWarning: check.reason,
      available: false
    };
  }

  const colorRes = resolveColorCodeFromText(rawColor, colors);
  const normSize = normalizeSizeToken(rawSize);

  if (colorRes.kind === 'CANONICAL' && normSize) {
    const matched = activeVariants.find(
      (v) =>
        v.color_code.toUpperCase() === colorRes.code!.toUpperCase() &&
        normalizeSizeToken(v.size_code) === normSize
    );
    if (matched) {
      const stock = matched.stock_quantity ?? 0;
      const reqQty = quantity && quantity > 0 ? quantity : 1;
      const outOfStock = stock <= 0 || stock < reqQty;
      let stockWarning: string | null = null;
      if (stock <= 0) {
        stockWarning = `Biến thể ${matched.variant_sku} hiện đã hết tồn kho (0 sản phẩm).`;
      } else if (stock < reqQty) {
        stockWarning = `Biến thể ${matched.variant_sku} chỉ còn ${stock} sản phẩm (khách đặt ${reqQty}).`;
      }
      return {
        matchedVariant: matched,
        suggestedPriceVnd: matched.price_vnd && matched.price_vnd > 0 ? matched.price_vnd : null,
        outOfStock,
        stockWarning,
        available: true
      };
    }
  }

  const matchingActive = activeVariants.filter((v) => {
    const matchColor =
      colorRes.kind !== 'CANONICAL' || v.color_code.toUpperCase() === colorRes.code!.toUpperCase();
    const matchSize = !normSize || normalizeSizeToken(v.size_code) === normSize;
    return matchColor && matchSize;
  });

  const priced = matchingActive.filter((v) => (v.price_vnd ?? 0) > 0);
  const inStockPriced = priced.filter((v) => (v.stock_quantity ?? 0) > 0);
  const candidates = inStockPriced.length > 0 ? inStockPriced : priced;
  const suggestedPriceVnd =
    candidates.length > 0 ? Math.min(...candidates.map((v) => v.price_vnd)) : null;

  return {
    matchedVariant: null,
    suggestedPriceVnd,
    outOfStock: false,
    stockWarning: null,
    available: true
  };
}

export function getActiveColorNamesForVariants(
  variants: readonly ProductVariantResponse[],
  colors: readonly ColorResponse[] = []
): string[] {
  const seen = new Set<string>();
  for (const v of variants || []) {
    if (v.active && v.color_code) {
      seen.add(resolveColorDisplayName(v.color_code, colors));
    }
  }
  return Array.from(seen);
}

export function getActiveSizesForVariants(variants: readonly ProductVariantResponse[]): string[] {
  const seen = new Set<string>();
  for (const v of variants || []) {
    if (v.active && v.size_code) {
      seen.add(v.size_code);
    }
  }
  return Array.from(seen);
}

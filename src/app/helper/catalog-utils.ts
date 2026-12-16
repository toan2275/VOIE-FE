import { CategoryResponse, ProductResponse } from '../dto/response/Catalog/CatalogResponse';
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

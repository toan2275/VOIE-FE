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

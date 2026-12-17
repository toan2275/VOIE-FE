import { ColorResponse } from '../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../dto/response/Catalog/VariantResponse';
import {
  checkSelectionAgainstVariants,
  formatActiveVariantLabels,
  getActiveColorNamesForVariants,
  getActiveSizesForVariants,
  normalizeSizeToken,
  resolveColorDisplayName,
  resolveOrderLineVariantMatch
} from './catalog-utils';

describe('catalog-utils variant helpers', () => {
  const colors: ColorResponse[] = [
    { id: '1', code: 'BLACK', name: 'Đen', aliases: ['den', 'đen'], ambiguous: false, reason: null },
    { id: '2', code: 'WHITE', name: 'Trắng', aliases: ['trang', 'trắng'], ambiguous: false, reason: null },
    { id: '3', code: 'NAVY', name: 'Xanh navy', aliases: ['xanh navy', 'navy'], ambiguous: false, reason: null }
  ];

  const variants: ProductVariantResponse[] = [
    {
      id: 'v1',
      product_sku: 'AT-01',
      product_name: 'Áo thun basic',
      variant_sku: 'AT-01-BLACK-M',
      color_code: 'BLACK',
      size_code: 'M',
      price_vnd: 159000,
      stock_quantity: 0,
      image_url: null,
      active: false
    },
    {
      id: 'v2',
      product_sku: 'AT-01',
      product_name: 'Áo thun basic',
      variant_sku: 'AT-01-WHITE-L',
      color_code: 'WHITE',
      size_code: 'L',
      price_vnd: 159000,
      stock_quantity: 12,
      image_url: null,
      active: true
    },
    {
      id: 'v3',
      product_sku: 'AT-01',
      product_name: 'Áo thun basic',
      variant_sku: 'AT-01-NAVY-XL',
      color_code: 'NAVY',
      size_code: 'XL',
      price_vnd: 169000,
      stock_quantity: 0,
      image_url: null,
      active: true
    }
  ];

  it('normalizes size tokens including Freesize and 2XL aliases', () => {
    expect(normalizeSizeToken('fs')).toBe('FREESIZE');
    expect(normalizeSizeToken('free size')).toBe('FREESIZE');
    expect(normalizeSizeToken('2xl')).toBe('XXL');
    expect(normalizeSizeToken('xl')).toBe('XL');
  });

  it('maps color codes to display labels cleanly', () => {
    expect(resolveColorDisplayName('WHITE', colors)).toBe('Trắng');
    expect(resolveColorDisplayName('PINK', colors)).toBe('Hồng');
  });

  it('formats active variants sorting in-stock items before zero-stock items', () => {
    expect(formatActiveVariantLabels(variants, colors)).toEqual(['Trắng L', 'Xanh navy XL (hết hàng)']);
  });

  it('blocks missing, unlisted, paused, and empty-variant selections', () => {
    expect(checkSelectionAgainstVariants('Trắng', 'XL', variants, colors).available).toBeFalse();
    expect(checkSelectionAgainstVariants('đỏ', 'L', variants, colors).available).toBeFalse();
    expect(checkSelectionAgainstVariants('Trắng', 'XS', variants, colors).available).toBeFalse();
    expect(checkSelectionAgainstVariants('Đen', 'M', variants, colors)).toEqual({
      available: false,
      reason: 'Phân loại AT-01-BLACK-M (màu Đen size M) hiện đang tạm ngưng bán.'
    });
    expect(checkSelectionAgainstVariants('Trắng', 'L', [], colors).available).toBeFalse();
    expect(checkSelectionAgainstVariants('Trắng', 'L', variants, colors)).toEqual({
      available: true,
      reason: null
    });
  });

  it('auto-resolves unit price and stock warnings for partial and exact variant matches', () => {
    const partialSkuOnly = resolveOrderLineVariantMatch('', '', 1, variants, colors);
    expect(partialSkuOnly.available).toBeTrue();
    expect(partialSkuOnly.matchedVariant).toBeNull();
    expect(partialSkuOnly.suggestedPriceVnd).toBe(159000);

    const exactNavyXl = resolveOrderLineVariantMatch('Xanh navy', 'XL', 1, variants, colors);
    expect(exactNavyXl.available).toBeTrue();
    expect(exactNavyXl.matchedVariant?.id).toBe('v3');
    expect(exactNavyXl.suggestedPriceVnd).toBe(169000);
    expect(exactNavyXl.outOfStock).toBeTrue();
    expect(exactNavyXl.stockWarning).toContain('AT-01-NAVY-XL');

    const exactWhiteL = resolveOrderLineVariantMatch('Trắng', 'L', 2, variants, colors);
    expect(exactWhiteL.available).toBeTrue();
    expect(exactWhiteL.matchedVariant?.id).toBe('v2');
    expect(exactWhiteL.suggestedPriceVnd).toBe(159000);
    expect(exactWhiteL.outOfStock).toBeFalse();
    expect(exactWhiteL.stockWarning).toBeNull();

    const missingCombo = resolveOrderLineVariantMatch('Trắng', 'XL', 1, variants, colors);
    expect(missingCombo.available).toBeFalse();
    expect(missingCombo.matchedVariant).toBeNull();
    expect(missingCombo.suggestedPriceVnd).toBe(159000);
    expect(missingCombo.outOfStock).toBeTrue();

    expect(getActiveColorNamesForVariants(variants, colors)).toEqual(['Trắng', 'Xanh navy']);
    expect(getActiveSizesForVariants(variants)).toEqual(['L', 'XL']);
  });
});

export interface UpsertVariantRequest {
  product_sku: string;
  variant_sku: string;
  color_code: string;
  size_code: string;
  price_vnd: number;
  stock_quantity: number;
  image_url?: string;
  active?: boolean;
  create_only?: boolean;
}

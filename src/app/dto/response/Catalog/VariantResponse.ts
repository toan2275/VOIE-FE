export interface ProductVariantResponse {
  id: string;
  product_sku: string;
  product_name: string | null;
  variant_sku: string;
  color_code: string;
  size_code: string;
  price_vnd: number;
  stock_quantity: number;
  image_url: string | null;
  active: boolean;
}

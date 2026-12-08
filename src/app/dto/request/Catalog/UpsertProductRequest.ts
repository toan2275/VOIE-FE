export interface UpsertProductRequest {
  sku: string;
  category_id: string;
  name: string;
  aliases?: string[];
}

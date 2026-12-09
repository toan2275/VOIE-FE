export interface UpsertProductRequest {
  sku?: string;
  category_id: string;
  name: string;
  aliases?: string[];
}

export interface UpsertColorRequest {
  code: string;
  name: string;
  aliases?: string[];
  ambiguous?: boolean;
  reason?: string;
}

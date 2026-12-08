export interface CategoryResponse {
  id: string;
  category_id: string;
  category_code: string;
  category_name: string;
  aliases: string[];
}

export interface ProductResponse {
  id: string;
  sku: string;
  category_id: string;
  category_code: string;
  category_name: string;
  name: string;
  aliases: string[];
  active: boolean;
}

export interface ColorResponse {
  id: string;
  code: string;
  name: string;
  aliases: string[];
  ambiguous: boolean;
  reason: string | null;
}

export interface SizeResponse {
  id: string;
  code: string;
  aliases: string[];
  ambiguous: boolean;
  reason: string | null;
}

export interface CatalogOverviewResponse {
  saved?: ProductResponse | ColorResponse | unknown;
  categories: CategoryResponse[];
  products: ProductResponse[];
  colors: ColorResponse[];
  sizes: SizeResponse[];
}

import { BrandReference } from './brand.models';
import { CategoryReference } from './category.models';

export type ProductBrandReference = BrandReference;
export type ProductCategoryReference = CategoryReference;

export interface Product {
  idProduct: string;
  name: string;
  description: string | null;
  purchasePrice?: number | null;
  salePrice: number | null;
  imageUrl: string | null;
  status: string | null;
  idBrand?: string | null;
  brandName?: string | null;
  idCategory?: string | null;
  categoryName?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  parentBrand?: ProductBrandReference | null;
  parentCategory?: ProductCategoryReference | null;
}

export interface ProductSearchRequest {
  name?: string;
  idCategory?: string;
  idBrand?: string;
  minSalePrice?: number;
  maxSalePrice?: number;
  page?: number;
  size?: number;
}

export interface ProductSearchResult {
  items: Product[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProductUpsertRequest {
  name: string;
  description: string | null;
  purchasePrice: number;
  salePrice: number;
  imageUrl: string | null;
  idCategory: string;
  idBrand: string;
}

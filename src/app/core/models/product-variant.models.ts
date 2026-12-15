export interface ProductVariant {
  idProductVariant: string;
  idProduct: string;
  productName: string;
  size: number | null;
  color: string | null;
  barcode: string | null;
  stock: number | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ProductVariantUpsertRequest {
  idProduct: string;
  size: number;
  color: string;
  barcode: string | null;
}

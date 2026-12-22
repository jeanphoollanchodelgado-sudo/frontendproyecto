export interface CartItemRequest {
  idProductVariant: string;
  quantity: number;
}

export interface CartDetailResponse {
  idCartDetail: string;
  idProduct: string;
  productName: string;
  imageUrl: string | null;
  idProductVariant: string;
  size: number | null;
  color: string | null;
  barcode: string | null;
  availableStock: number | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface CartResponse {
  idCart: string;
  details: CartDetailResponse[];
  total: number;
}

export interface OrderDetail {
  idOrderDetail: string;
  idOrder: string;
  idProductVariant: string;
  productName: string;
  size: number | null;
  color: string | null;
  quantity: number | null;
  unitPrice: number | null;
  subtotal: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrderDetailCreateRequest {
  idOrder: string;
  idProductVariant: string;
  quantity: number | null;
}

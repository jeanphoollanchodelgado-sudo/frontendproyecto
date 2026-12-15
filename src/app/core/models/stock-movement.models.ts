export type StockMovementType = 'ENTRY' | 'EXIT' | 'ADJUSTMENT';

export interface StockMovement {
  idStockMovement: string;
  idProductVariant: string;
  productName: string;
  size: number | null;
  color: string | null;
  idUser: string | null;
  idOrder: string | null;
  movementType: string;
  quantity: number | null;
  description: string | null;
  movementDate: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface StockMovementCreateRequest {
  idProductVariant: string;
  idUser: string;
  movementType: StockMovementType;
  quantity: number;
  description: string | null;
}

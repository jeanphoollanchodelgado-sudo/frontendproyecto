export interface OrderPayment {
  idPayment: string;
  idOrder: string;
  orderCode: string;
  paymentMethod: string;
  paymentProvider: string | null;
  amount: number;
  paymentDate: string | null;
  status: string;
  reference: string | null;
  transactionId: string | null;
  createdAt: string;
  updatedAt: string;
}

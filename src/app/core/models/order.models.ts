import { CartDetailResponse } from './cart.models';
import { OrderDetail } from './order-detail.models';

export interface Order {
  idOrder: string;
  idCustomer: string;
  customerName: string;
  orderCode: string;
  orderDate: string | null;
  total: number | null;
  subtotal: number | null;
  igv: number | null;
  status: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  deliveryType: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrderCreateRequest {
  idCart: string;
  deliveryType?: string;
  deliveryAddress?: string;
  notes?: string;
}

export interface CheckoutRequest {
  firstName: string;
  surName: string;
  documentType: string | null;
  documentNumber: string | null;
  phone: string;
  deliveryType: string;
  deliveryAddress: string;
  deliveryReference: string | null;
}

export interface CheckoutSummary {
  firstName: string | null;
  surName: string | null;
  documentType: string | null;
  documentNumber: string | null;
  phone: string | null;
  address: string | null;
  details: CartDetailResponse[];
  subtotal: number;
  igv: number;
  total: number;
}

export interface MyOrder {
  idOrder: string;
  orderCode: string;
  orderDate: string | null;
  total: number;
  subtotal: number;
  igv: number;
  status: string;
  deliveryType: string;
  deliveryAddress: string | null;
  notes: string | null;
  details: OrderDetail[];
}

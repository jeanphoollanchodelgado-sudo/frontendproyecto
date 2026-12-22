import { OrderPayment } from './order-payment.models';

export type Payment = OrderPayment;

export interface PaymentCreateRequest {
  idOrder: string;
  paymentMethod: string;
  paymentProvider?: string;
  reference?: string;
}

export type PaymentSimulationResult = 'APPROVED' | 'REJECTED' | 'PENDING';

export interface PaymentSimulationRequest {
  result: PaymentSimulationResult;
}

export type SimulatedPaymentMethod =
  | 'TARJETA_SIMULADA'
  | 'YAPE_SIMULADO'
  | 'PLIN_SIMULADO';

export interface ClientPaymentSimulationRequest extends PaymentSimulationRequest {
  paymentMethod: SimulatedPaymentMethod;
}

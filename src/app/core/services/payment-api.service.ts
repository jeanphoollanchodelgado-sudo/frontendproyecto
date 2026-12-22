import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api } from '../../api/api';
import { apipaymentgetall } from '../../api/fn/payment/apipaymentgetall';
import { apipaymentgetbyid } from '../../api/fn/payment/apipaymentgetbyid';
import { apipaymentinsert } from '../../api/fn/payment/apipaymentinsert';
import { apipaymentsimulate } from '../../api/fn/payment/apipaymentsimulate';
import {
  ClientPaymentSimulationRequest,
  Payment,
  PaymentCreateRequest,
  PaymentSimulationRequest
} from '../models/payment.models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PaymentApiService {
  private readonly api = inject(Api);
  private readonly http = inject(HttpClient);

  async getPayments(): Promise<Payment[]> {
    const payments = await this.api.invoke(apipaymentgetall);
    if (!Array.isArray(payments) || !payments.every(isPayment)) {
      throw new Error('El backend no devolvió una lista de pagos válida.');
    }
    return payments;
  }

  async getPaymentById(id: string): Promise<Payment> {
    const payment = await this.api.invoke(apipaymentgetbyid, { id });
    if (!isPayment(payment)) {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el pago.');
    }
    return payment;
  }

  async createPayment(request: PaymentCreateRequest): Promise<Payment> {
    const body = {
      idOrder: request.idOrder,
      paymentMethod: request.paymentMethod,
      ...(request.paymentProvider ? { paymentProvider: request.paymentProvider } : {}),
      ...(request.reference ? { reference: request.reference } : {})
    };
    const payment = await this.api.invoke(apipaymentinsert, {
      body
    });
    if (!isPayment(payment)) {
      throw new Error('El backend no confirmó el registro del pago.');
    }
    return payment;
  }

  async simulatePayment(idPayment: string, request: PaymentSimulationRequest): Promise<Payment> {
    const payment = await this.api.invoke(apipaymentsimulate, {
      idPayment,
      body: request
    });
    if (!isPayment(payment)) {
      throw new Error('El backend no devolvió un pago válido después de la simulación.');
    }
    return payment;
  }

  async simulateMyOrderPayment(
    idOrder: string,
    request: ClientPaymentSimulationRequest
  ): Promise<Payment> {
    const payment = await firstValueFrom(this.http.post<unknown>(
      `${environment.apiUrl}/api/payment/me/orders/${encodeURIComponent(idOrder)}/simulate`,
      request
    ));
    if (!isPayment(payment)) {
      throw new Error('El backend no devolvió un pago válido después de la simulación.');
    }
    return payment;
  }
}

function isPayment(value: unknown): value is Payment {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const payment = value as Record<string, unknown>;
  return typeof payment['idPayment'] === 'string'
    && typeof payment['idOrder'] === 'string'
    && typeof payment['orderCode'] === 'string'
    && typeof payment['paymentMethod'] === 'string'
    && (typeof payment['paymentProvider'] === 'string' || payment['paymentProvider'] === null)
    && typeof payment['amount'] === 'number'
    && (typeof payment['paymentDate'] === 'string' || payment['paymentDate'] === null)
    && typeof payment['status'] === 'string'
    && (typeof payment['reference'] === 'string' || payment['reference'] === null)
    && (typeof payment['transactionId'] === 'string' || payment['transactionId'] === null)
    && typeof payment['createdAt'] === 'string'
    && typeof payment['updatedAt'] === 'string';
}

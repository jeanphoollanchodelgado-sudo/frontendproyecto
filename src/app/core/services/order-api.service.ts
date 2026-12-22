import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api } from '../../api/api';
import { apiordergetall } from '../../api/fn/order/apiordergetall';
import { apiordergetbyid } from '../../api/fn/order/apiordergetbyid';
import { apiorderdetailgetall } from '../../api/fn/order-detail/apiorderdetailgetall';
import { apipaymentgetbyorder } from '../../api/fn/payment/apipaymentgetbyorder';
import { environment } from '../../../environments/environment';
import { OrderDetail } from '../models/order-detail.models';
import { CheckoutRequest, CheckoutSummary, MyOrder, Order } from '../models/order.models';
import { OrderPayment } from '../models/order-payment.models';

@Injectable({ providedIn: 'root' })
export class OrderApiService {
  private readonly api = inject(Api);
  private readonly http = inject(HttpClient);

  async getCheckoutSummary(): Promise<CheckoutSummary> {
    return this.requireCheckoutSummary(await firstValueFrom(
      this.http.get<unknown>(`${environment.apiUrl}/api/order/me/checkout-summary`)
    ));
  }

  async createMyOrder(request: CheckoutRequest): Promise<MyOrder> {
    return this.requireMyOrder(await firstValueFrom(
      this.http.post<unknown>(`${environment.apiUrl}/api/order/me`, request)
    ));
  }

  async getMyOrders(): Promise<MyOrder[]> {
    const orders = await firstValueFrom(
      this.http.get<unknown>(`${environment.apiUrl}/api/order/me`)
    );
    if (!Array.isArray(orders) || !orders.every(isMyOrder)) {
      throw new Error('El backend no devolvió una lista válida de tus pedidos.');
    }
    return orders;
  }

  async getMyOrderById(id: string): Promise<MyOrder> {
    return this.requireMyOrder(await firstValueFrom(
      this.http.get<unknown>(
        `${environment.apiUrl}/api/order/me/${encodeURIComponent(id)}`
      )
    ));
  }

  async getOrders(): Promise<Order[]> {
    const orders = await this.api.invoke(apiordergetall);
    if (!Array.isArray(orders) || !orders.every(isOrder)) {
      throw new Error('El backend no devolvió una lista de pedidos válida.');
    }
    return orders;
  }

  async getOrderById(id: string): Promise<Order> {
    const order = await this.api.invoke(apiordergetbyid, { id });
    if (!isOrder(order)) {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el pedido.');
    }
    return order;
  }

  async updateFulfillmentStatus(idOrder: string, status: 'ENVIADO' | 'ENTREGADO'): Promise<Order> {
    const order = await firstValueFrom(this.http.patch<unknown>(
      `${environment.apiUrl}/api/order/${encodeURIComponent(idOrder)}/status`,
      { status }
    ));
    if (!isOrder(order)) {
      throw new Error('El backend no devolvió un pedido válido después del cambio de estado.');
    }
    return order;
  }

  async getOrderDetails(idOrder: string): Promise<OrderDetail[]> {
    const details = await this.api.invoke(apiorderdetailgetall);
    if (!Array.isArray(details) || !details.every(isOrderDetail)) {
      throw new Error('El backend no devolvió una lista válida de detalles de pedidos.');
    }
    return details.filter((detail) => detail.idOrder === idOrder);
  }

  async getOrderPayments(idOrder: string): Promise<OrderPayment[]> {
    const payments = await this.api.invoke(apipaymentgetbyorder, { idOrder });
    if (!Array.isArray(payments) || !payments.every(isOrderPayment)) {
      throw new Error('El backend no devolvió una lista válida de pagos del pedido.');
    }
    return payments;
  }

  private requireCheckoutSummary(value: unknown): CheckoutSummary {
    if (
      typeof value !== 'object'
      || value === null
      || !Array.isArray((value as Record<string, unknown>)['details'])
      || !((value as Record<string, unknown>)['details'] as unknown[]).every(isCartDetail)
      || !isFiniteNumber((value as Record<string, unknown>)['subtotal'])
      || !isFiniteNumber((value as Record<string, unknown>)['igv'])
      || !isFiniteNumber((value as Record<string, unknown>)['total'])
    ) {
      throw new Error('El backend devolvió un resumen de checkout inválido.');
    }
    return value as CheckoutSummary;
  }

  private requireMyOrder(value: unknown): MyOrder {
    if (!isMyOrder(value)) {
      throw new Error('El backend devolvió un pedido vacío o inválido.');
    }
    return value;
  }
}

function isOrder(value: unknown): value is Order {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const order = value as Record<string, unknown>;
  return typeof order['idOrder'] === 'string'
    && typeof order['idCustomer'] === 'string'
    && typeof order['customerName'] === 'string'
    && typeof order['orderCode'] === 'string';
}

function isOrderDetail(value: unknown): value is OrderDetail {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const detail = value as Record<string, unknown>;
  return typeof detail['idOrderDetail'] === 'string'
    && typeof detail['idOrder'] === 'string'
    && typeof detail['idProductVariant'] === 'string'
    && typeof detail['productName'] === 'string';
}

function isOrderPayment(value: unknown): value is OrderPayment {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const payment = value as Record<string, unknown>;
  return typeof payment['idPayment'] === 'string'
    && typeof payment['idOrder'] === 'string'
    && typeof payment['orderCode'] === 'string'
    && typeof payment['paymentMethod'] === 'string'
    && typeof payment['status'] === 'string';
}

function isCartDetail(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const detail = value as Record<string, unknown>;
  return typeof detail['idCartDetail'] === 'string'
    && typeof detail['idProductVariant'] === 'string'
    && typeof detail['productName'] === 'string'
    && isFiniteNumber(detail['quantity'])
    && Number.isInteger(detail['quantity'])
    && detail['quantity'] > 0
    && isFiniteNumber(detail['unitPrice'])
    && isFiniteNumber(detail['subtotal']);
}

function isMyOrder(value: unknown): value is MyOrder {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const order = value as Record<string, unknown>;
  return typeof order['idOrder'] === 'string'
    && typeof order['orderCode'] === 'string'
    && typeof order['status'] === 'string'
    && typeof order['deliveryType'] === 'string'
    && isFiniteNumber(order['total'])
    && isFiniteNumber(order['subtotal'])
    && isFiniteNumber(order['igv'])
    && Array.isArray(order['details'])
    && order['details'].every(isOrderDetail);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Order } from '../models/order.models';
import { OrderDetail } from '../models/order-detail.models';
import { OrderPayment } from '../models/order-payment.models';
import { CheckoutSummary, MyOrder } from '../models/order.models';
import { OrderApiService } from './order-api.service';

const order: Order = {
  idOrder: 'order-123',
  idCustomer: 'customer-456',
  customerName: 'Cliente de prueba',
  orderCode: 'PED-AB12CD34',
  orderDate: '2026-01-01T10:00:00Z',
  total: 118,
  subtotal: 100,
  igv: 18,
  status: 'Pendiente',
  deliveryType: 'Recojo',
  deliveryAddress: null,
  notes: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

const detail: OrderDetail = {
  idOrderDetail: 'detail-789',
  idOrder: 'order-123',
  idProductVariant: 'variant-987',
  productName: 'Calzado',
  size: 38,
  color: 'Negro',
  quantity: 2,
  unitPrice: 59,
  subtotal: 118,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

const payment: OrderPayment = {
  idPayment: 'payment-456',
  idOrder: 'order-123',
  orderCode: 'PED-AB12CD34',
  paymentMethod: 'Tarjeta',
  paymentProvider: null,
  amount: 118,
  paymentDate: null,
  status: 'Pendiente',
  reference: null,
  transactionId: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

const checkoutSummary: CheckoutSummary = {
  firstName: 'Cliente',
  surName: 'Prueba',
  documentType: null,
  documentNumber: null,
  phone: '999111222',
  address: 'Av. Ejemplo 123',
  details: [{
    idCartDetail: 'cart-detail-1',
    idProduct: 'product-1',
    productName: 'Calzado',
    imageUrl: null,
    idProductVariant: 'variant-987',
    size: 38,
    color: 'Negro',
    barcode: null,
    availableStock: 5,
    quantity: 2,
    unitPrice: 59,
    subtotal: 118
  }],
  subtotal: 100,
  igv: 18,
  total: 118
};

const myOrder: MyOrder = {
  idOrder: order.idOrder,
  orderCode: order.orderCode,
  orderDate: order.orderDate,
  total: 118,
  subtotal: 100,
  igv: 18,
  status: 'Pendiente',
  deliveryType: 'Recojo',
  deliveryAddress: 'Av. Ejemplo 123',
  notes: 'Puerta lateral',
  details: [detail]
};

describe('OrderApiService', () => {
  let service: OrderApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [OrderApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(OrderApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads the backend checkout summary with tax amounts and profile fields', async () => {
    const result = service.getCheckoutSummary();
    const request = httpTesting.expectOne(
      'http://localhost:8080/api/order/me/checkout-summary'
    );
    expect(request.request.method).toBe('GET');
    request.flush(checkoutSummary);
    await expect(result).resolves.toEqual(checkoutSummary);
  });

  it('creates a client order without sending cart IDs or monetary amounts', async () => {
    const requestBody = {
      firstName: 'Cliente',
      surName: 'Prueba',
      documentType: null,
      documentNumber: null,
      phone: '999111222',
      deliveryType: 'Recojo',
      deliveryAddress: 'Av. Ejemplo 123',
      deliveryReference: 'Puerta lateral'
    };
    const result = service.createMyOrder(requestBody);
    const request = httpTesting.expectOne('http://localhost:8080/api/order/me');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(requestBody);
    expect(request.request.body.idCart).toBeUndefined();
    expect(request.request.body.total).toBeUndefined();
    request.flush(myOrder);
    await expect(result).resolves.toEqual(myOrder);
  });

  it('loads only the authenticated client order endpoints for history and detail', async () => {
    const history = service.getMyOrders();
    const historyRequest = httpTesting.expectOne('http://localhost:8080/api/order/me');
    expect(historyRequest.request.method).toBe('GET');
    historyRequest.flush([myOrder]);
    await expect(history).resolves.toEqual([myOrder]);

    const detailResult = service.getMyOrderById(myOrder.idOrder);
    const detailRequest = httpTesting.expectOne(
      `http://localhost:8080/api/order/me/${myOrder.idOrder}`
    );
    expect(detailRequest.request.method).toBe('GET');
    detailRequest.flush(myOrder);
    await expect(detailResult).resolves.toEqual(myOrder);
  });

  it('lists orders from the backend', async () => {
    const result = service.getOrders();
    httpTesting.expectOne('http://localhost:8080/api/order').flush([order]);
    await expect(result).resolves.toEqual([order]);
  });

  it('loads one order using its actual identifier', async () => {
    const result = service.getOrderById(order.idOrder);
    httpTesting.expectOne('http://localhost:8080/api/order/order-123').flush(order);
    await expect(result).resolves.toEqual(order);
  });

  it('filters the backend detail list by the requested order', async () => {
    const result = service.getOrderDetails(order.idOrder);
    httpTesting.expectOne('http://localhost:8080/api/order-detail').flush([
      detail,
      { ...detail, idOrderDetail: 'other-detail', idOrder: 'other-order' }
    ]);
    await expect(result).resolves.toEqual([detail]);
  });

  it('returns an empty detail list when the order has no lines', async () => {
    const result = service.getOrderDetails(order.idOrder);
    httpTesting.expectOne('http://localhost:8080/api/order-detail').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads read-only payment statuses by order ID', async () => {
    const result = service.getOrderPayments(order.idOrder);
    httpTesting.expectOne('http://localhost:8080/api/payment/order/order-123').flush([payment]);
    await expect(result).resolves.toEqual([payment]);
  });

  it('propagates a missing-order response', async () => {
    const result = service.getOrderById('missing-order');
    httpTesting.expectOne('http://localhost:8080/api/order/missing-order')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await expect(result).rejects.toBeTruthy();
  });
});

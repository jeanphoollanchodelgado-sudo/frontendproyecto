import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Payment } from '../models/payment.models';
import { PaymentApiService } from './payment-api.service';

const payment: Payment = {
  idPayment: 'payment-456',
  idOrder: 'order-123',
  orderCode: 'PED-AB12CD34',
  paymentMethod: 'Simulación académica',
  paymentProvider: 'Simulador académico',
  amount: 118,
  paymentDate: null,
  status: 'Pendiente',
  reference: null,
  transactionId: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

describe('PaymentApiService', () => {
  let service: PaymentApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PaymentApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(PaymentApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists payments and accepts an empty list', async () => {
    const result = service.getPayments();
    httpTesting.expectOne('http://localhost:8080/api/payment').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads one payment through the dynamic ID endpoint', async () => {
    const result = service.getPaymentById(payment.idPayment);
    httpTesting.expectOne('http://localhost:8080/api/payment/payment-456').flush(payment);
    await expect(result).resolves.toEqual(payment);
  });

  it('registers a pending payment without sending an amount', async () => {
    const result = service.createPayment({
      idOrder: payment.idOrder,
      paymentMethod: 'Simulación académica',
      paymentProvider: 'Simulador académico'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/payment');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      idOrder: payment.idOrder,
      paymentMethod: 'Simulación académica',
      paymentProvider: 'Simulador académico'
    });
    request.flush(payment);
    await expect(result).resolves.toEqual(payment);
  });

  it('sends only an allowed simulation result to the payment simulation route', async () => {
    const approved: Payment = { ...payment, status: 'APPROVED' };
    const result = service.simulatePayment(payment.idPayment, { result: 'APPROVED' });
    const request = httpTesting.expectOne('http://localhost:8080/api/payment/payment-456/simulate');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ result: 'APPROVED' });
    request.flush(approved);
    await expect(result).resolves.toEqual(approved);
  });

  it('sends the selected method and simulation result for the client order payment', async () => {
    const paid: Payment = { ...payment, status: 'PAGADO', paymentMethod: 'YAPE_SIMULADO' };
    const result = service.simulateMyOrderPayment('order-123', {
      paymentMethod: 'YAPE_SIMULADO',
      result: 'APPROVED'
    });
    const request = httpTesting.expectOne(
      'http://localhost:8080/api/payment/me/orders/order-123/simulate'
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      paymentMethod: 'YAPE_SIMULADO',
      result: 'APPROVED'
    });
    expect(request.request.body.cardNumber).toBeUndefined();
    request.flush(paid);
    await expect(result).resolves.toEqual(paid);
  });

  it('rejects malformed payment responses', async () => {
    const result = service.getPaymentById(payment.idPayment);
    httpTesting.expectOne('http://localhost:8080/api/payment/payment-456').flush({});
    await expect(result).rejects.toThrow('El backend devolvió una respuesta vacía o inválida para el pago.');
  });
});

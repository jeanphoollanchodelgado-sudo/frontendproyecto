import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Order } from '../../core/models/order.models';
import { OrderDetail } from '../../core/models/order-detail.models';
import { OrderPayment } from '../../core/models/order-payment.models';
import { OrderApiService } from '../../core/services/order-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { OrderManagementPageComponent } from './order-management-page';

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
  paymentMethod: null,
  paymentStatus: null,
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

describe('OrderManagementPageComponent', () => {
  let fixture: ComponentFixture<OrderManagementPageComponent>;
  let orderApi: Pick<OrderApiService, 'getOrders' | 'getOrderById' | 'getOrderDetails' | 'getOrderPayments'>;
  const receiptApi = {
    getReceiptByOrder: async () => {
      throw new Error('No receipt exists');
    }
  };

  beforeEach(async () => {
    orderApi = {
      getOrders: async () => [order],
      getOrderById: async () => order,
      getOrderDetails: async () => [detail],
      getOrderPayments: async () => [payment]
    };

    await TestBed.configureTestingModule({
      imports: [OrderManagementPageComponent],
      providers: [
        { provide: OrderApiService, useValue: orderApi },
        { provide: ReceiptApiService, useValue: receiptApi }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrderManagementPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders the order returned by the API service', () => {
    expect(fixture.nativeElement.textContent).toContain('PED-AB12CD34');
    expect(fixture.nativeElement.textContent).toContain('Cliente de prueba');
  });

  it('loads the selected order and its returned detail lines', async () => {
    await fixture.componentInstance.showDetails(order);
    fixture.detectChanges();

    expect(fixture.componentInstance.selectedOrder()).toEqual(order);
    expect(fixture.componentInstance.orderDetails()).toEqual([detail]);
    expect(fixture.componentInstance.orderPayments()).toEqual([payment]);
    expect(fixture.nativeElement.textContent).toContain('Calzado');
    expect(fixture.nativeElement.textContent).toContain('Pendiente');
  });
});

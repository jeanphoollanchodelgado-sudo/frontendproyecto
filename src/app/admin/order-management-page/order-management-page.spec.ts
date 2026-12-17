import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Order } from '../../core/models/order.models';
import { OrderDetail } from '../../core/models/order-detail.models';
import { OrderPayment } from '../../core/models/order-payment.models';
import { Receipt } from '../../core/models/receipt.models';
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

const receipt: Receipt = {
  idReceipt: 'receipt-1',
  idOrder: order.idOrder,
  receiptType: 'BOLETA',
  receiptNumber: 'B001-000001',
  customerDocumentType: 'DNI',
  customerDocumentNumber: '12345678',
  customerName: 'Cliente de prueba',
  customerAddress: null,
  subtotal: 100,
  igv: 18,
  total: 118,
  issueDate: '2026-01-01T10:00:00Z',
  createdAt: '2026-01-01T10:00:00Z'
};

describe('OrderManagementPageComponent', () => {
  let fixture: ComponentFixture<OrderManagementPageComponent>;
  let orderApi: Record<string, ReturnType<typeof vi.fn>>;
  let receiptApi: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    orderApi = {
      getOrders: vi.fn().mockResolvedValue([order]),
      getOrderById: vi.fn().mockResolvedValue(order),
      getOrderDetails: vi.fn().mockResolvedValue([detail]),
      getOrderPayments: vi.fn().mockResolvedValue([payment]),
      updateFulfillmentStatus: vi.fn().mockResolvedValue({ ...order, status: 'ENVIADO' })
    };
    receiptApi = {
      getReceiptByOrder: vi.fn().mockRejectedValue(new HttpErrorResponse({ status: 404 })),
      downloadPdf: vi.fn().mockResolvedValue({ blob: new Blob(['pdf']), filename: 'receipt.pdf' })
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

  it('renders order and payment states with normalized Spanish labels and consistent badges', () => {
    const component = fixture.componentInstance;
    component.orders.set([
      { ...order, status: 'EN_PREPARACION', paymentStatus: 'APPROVED' },
      { ...order, idOrder: 'order-paid', status: 'En preparación', paymentStatus: 'PAGADO' },
      { ...order, idOrder: 'order-pending', status: 'PENDIENTE_PAGO', paymentStatus: null },
      { ...order, idOrder: 'order-cancelled', status: 'CANCELADO', paymentStatus: 'CANCELLED' }
    ]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const paymentBadges = Array.from(
      root.querySelectorAll<HTMLElement>('.status-badge:not(.order-status)')
    );
    expect(paymentBadges.map((badge) => badge.textContent?.trim()))
      .toEqual(['Pagado', 'Pagado', 'Pendiente', 'Cancelado']);
    expect(paymentBadges[0].dataset['severity']).toBe('success');
    expect(paymentBadges[1].dataset['severity']).toBe('success');

    const orderBadges = Array.from(root.querySelectorAll<HTMLElement>('.order-status'));
    expect(orderBadges.map((badge) => badge.textContent?.trim()))
      .toEqual(['En preparación', 'En preparación', 'Pendiente de pago', 'Cancelado']);
    expect(orderBadges[0].dataset['severity']).toBe('success');
    expect(orderBadges[2].dataset['severity']).toBe('warn');
    expect(orderBadges[3].dataset['severity']).toBe('danger');

    expect(component.statusLabel('ENVIADO')).toBe('Enviado');
    expect(component.paymentStatusLabel('REJECTED')).toBe('Rechazado');
    expect(component.paymentStatusLabel('CANCELLED')).toBe('Cancelado');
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

  it('normalizes order status filters and searches across order and payment values', () => {
    const component = fixture.componentInstance;
    component.orders.set([
      order,
      { ...order, idOrder: 'order-2', orderCode: 'PED-2', status: 'PENDIENTE_PAGO', paymentMethod: 'Yape' },
      { ...order, idOrder: 'order-3', status: 'ENVIADO', paymentStatus: 'PAGADO' }
    ]);

    component.updateStatusFilter({ target: { value: 'PENDIENTE_PAGO' } } as unknown as Event);
    expect(component.filteredOrders().map((item) => item.idOrder)).toEqual([order.idOrder, 'order-2']);
    component.updateSearch({ target: { value: 'yape' } } as unknown as Event);
    expect(component.filteredOrders().map((item) => item.idOrder)).toEqual(['order-2']);
    component.updateSearch({ target: { value: 'missing' } } as unknown as Event);
    expect(component.filteredOrders()).toEqual([]);
    component.updateStatusFilter({ target: { value: 'TODOS' } } as unknown as Event);
    component.updateSearch({ target: { value: '' } } as unknown as Event);
    expect(component.filteredOrders()).toHaveLength(3);
  });

  it('handles independent detail, payment, and receipt failures', async () => {
    orderApi['getOrderDetails'].mockRejectedValueOnce(new Error('details unavailable'));
    orderApi['getOrderPayments'].mockRejectedValueOnce(new Error('payments unavailable'));
    receiptApi['getReceiptByOrder'].mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));

    await fixture.componentInstance.showDetails(order);

    expect(fixture.componentInstance.detailsError()).toContain('details unavailable');
    expect(fixture.componentInstance.paymentError()).toContain('payments unavailable');
    expect(fixture.componentInstance.receipt()).toBeNull();
    expect(fixture.componentInstance.receiptError()).toBeNull();
    expect(fixture.componentInstance.detailsLoading()).toBe(false);

    orderApi['getOrderById'].mockRejectedValueOnce(new Error('order unavailable'));
    await fixture.componentInstance.showDetails(order);
    expect(fixture.componentInstance.orderError()).toContain('order unavailable');
  });

  it('advances fulfillment status and reports a failed update', async () => {
    const component = fixture.componentInstance;
    const preparing = { ...order, status: 'EN_PREPARACION' };
    component.orders.set([preparing]);

    expect(component.nextStatus(preparing)).toBe('ENVIADO');
    expect(component.nextStatus({ ...preparing, status: 'ENVIADO' })).toBe('ENTREGADO');
    expect(component.nextStatus(order)).toBeNull();

    await component.advanceStatus(preparing);
    expect(orderApi['updateFulfillmentStatus']).toHaveBeenCalledWith(order.idOrder, 'ENVIADO');
    expect(component.selectedOrder()?.status).toBe('ENVIADO');
    expect(component.orders()[0].status).toBe('ENVIADO');

    orderApi['updateFulfillmentStatus'].mockRejectedValueOnce(new Error('update failed'));
    await component.advanceStatus(preparing);
    expect(component.statusUpdateError()).toContain('update failed');
    expect(component.statusUpdating()).toBe(false);
  });

  it('views, downloads, and releases receipt PDF URLs', async () => {
    const component = fixture.componentInstance;
    component.receipt.set(receipt);
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:receipt-preview');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    await component.viewReceipt();
    expect(receiptApi['downloadPdf']).toHaveBeenCalledWith(receipt.idReceipt, receipt.receiptNumber);
    expect(component.receiptPreviewUrl()).not.toBeNull();
    await component.viewReceipt();
    expect(revokeUrl).toHaveBeenCalledWith('blob:receipt-preview');

    await component.downloadReceipt();
    expect(click).toHaveBeenCalledOnce();
    expect(component.receiptDownloading()).toBe(false);
    component.ngOnDestroy();
    expect(revokeUrl).toHaveBeenCalledTimes(2);
    createUrl.mockRestore();
    revokeUrl.mockRestore();
    click.mockRestore();
  });

  it('handles receipt PDF failures and maps status severities', async () => {
    const component = fixture.componentInstance;
    component.receipt.set(receipt);
    receiptApi['downloadPdf'].mockRejectedValueOnce(new Error('pdf unavailable'));

    await component.viewReceipt();
    expect(component.receiptError()).toContain('pdf unavailable');
    receiptApi['downloadPdf'].mockRejectedValueOnce(new Error('download unavailable'));
    await component.downloadReceipt();
    expect(component.receiptError()).toContain('download unavailable');

    expect(component.statusLabel('  ')).toBe('No informado');
    expect(component.statusLabel('ENVIADO')).toBe('Enviado');
    expect(component.statusLabel('PENDIENTE_PAGO')).toBe('Pendiente de pago');
    expect(component.statusSeverity('EN_PREPARACION')).toBe('success');
    expect(component.statusSeverity('PENDIENTE')).toBe('warn');
    expect(component.statusSeverity('CANCELADO')).toBe('danger');
    expect(component.paymentStatusSeverity('PAGADO')).toBe('success');
    expect(component.paymentStatusLabel('APPROVED')).toBe('Pagado');
    expect(component.paymentStatusSeverity('RECHAZADO')).toBe('danger');
    expect(component.paymentStatusSeverity('PENDIENTE')).toBe('warn');
    expect(component.paymentStatusSeverity('UNKNOWN')).toBe('secondary');
  });
});

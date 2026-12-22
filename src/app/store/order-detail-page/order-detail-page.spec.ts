import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { MyOrder } from '../../core/models/order.models';
import { Receipt } from '../../core/models/receipt.models';
import { OrderApiService } from '../../core/services/order-api.service';
import { PaymentApiService } from '../../core/services/payment-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { OrderDetailPageComponent } from './order-detail-page';
import { vi } from 'vitest';

const order: MyOrder = {
  idOrder: 'order-456',
  orderCode: 'PED-AB12CD34',
  orderDate: '2026-01-01T10:00:00Z',
  total: 118,
  subtotal: 100,
  igv: 18,
  status: 'EN_PREPARACION',
  deliveryType: 'Recojo',
  deliveryAddress: null,
  notes: null,
  details: []
};

const receipt: Receipt = {
  idReceipt: 'receipt-1',
  idOrder: order.idOrder,
  receiptType: 'FACTURA',
  receiptNumber: 'F001-000001',
  customerDocumentType: 'RUC',
  customerDocumentNumber: '20123456789',
  customerName: 'Cliente de prueba',
  customerAddress: null,
  subtotal: 100,
  igv: 18,
  total: 118,
  issueDate: '2026-01-01T10:00:00Z',
  createdAt: '2026-01-01T10:00:00Z'
};

describe('OrderDetailPageComponent receipt flow', () => {
  let component: OrderDetailPageComponent;
  let createMyReceipt: ReturnType<typeof vi.fn>;
  let orderId: string | null;
  let getMyOrderById: ReturnType<typeof vi.fn>;
  let simulateMyOrderPayment: ReturnType<typeof vi.fn>;
  let getMyReceiptByOrder: ReturnType<typeof vi.fn>;
  let downloadMyPdf: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    orderId = order.idOrder;
    createMyReceipt = vi.fn().mockResolvedValue(receipt);
    getMyOrderById = vi.fn().mockResolvedValue(order);
    simulateMyOrderPayment = vi.fn().mockResolvedValue({ status: 'PAGADO', amount: 118 });
    getMyReceiptByOrder = vi.fn().mockRejectedValue(new HttpErrorResponse({ status: 404 }));
    downloadMyPdf = vi.fn().mockResolvedValue({ blob: new Blob(['pdf']), filename: 'receipt.pdf' });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { confirmation: true },
              paramMap: { get: () => orderId }
            }
          }
        },
        { provide: OrderApiService, useValue: { getMyOrderById } },
        { provide: PaymentApiService, useValue: { simulateMyOrderPayment } },
        {
          provide: ReceiptApiService,
          useValue: {
            getMyReceiptByOrder,
            createMyReceipt,
            downloadMyPdf
          }
        }
      ]
    });
    component = TestBed.runInInjectionContext(() => new OrderDetailPageComponent());
  });

  it('opens the receipt form when Boleta is selected directly from the placeholder', async () => {
    await component.loadOrder();

    expect(component.isPaid(order)).toBe(true);
    expect(component.receiptTypeSelected()).toBe(false);
    expect(component.receiptForm.controls.receiptType.value).toBe('');

    component.selectReceiptType({ target: { value: 'BOLETA' } } as unknown as Event);

    expect(component.receiptTypeSelected()).toBe(true);
    expect(component.receiptForm.controls.receiptType.value).toBe('BOLETA');
    expect(component.receiptForm.controls.customerDocumentType.value).toBe('DNI');
    component.receiptForm.controls.customerDocumentNumber.setValue('12345678');
    expect(component.receiptForm.controls.customerDocumentNumber.valid).toBe(true);

    component.receiptForm.controls.customerName.setValue('Datos anteriores');
    component.selectReceiptType({ target: { value: 'FACTURA' } } as unknown as Event);
    expect(component.receiptForm.controls.receiptType.value).toBe('FACTURA');
    expect(component.receiptForm.controls.customerDocumentType.value).toBe('RUC');
    expect(component.receiptForm.controls.customerDocumentNumber.value).toBe('');
    expect(component.receiptForm.controls.customerName.value).toBe('');
    component.receiptForm.controls.customerDocumentNumber.setValue('12345678');
    expect(component.receiptForm.controls.customerDocumentNumber.invalid).toBe(true);
    component.receiptForm.controls.customerDocumentNumber.setValue('20123456789');
    expect(component.receiptForm.controls.customerDocumentNumber.valid).toBe(true);

    component.selectReceiptType({ target: { value: 'BOLETA' } } as unknown as Event);
    expect(component.receiptForm.controls.customerDocumentType.value).toBe('DNI');
    expect(component.receiptForm.controls.customerDocumentNumber.value).toBe('');
  });

  it('does not submit receipt data before the client selects a type', async () => {
    await component.loadOrder();
    component.receiptForm.controls.customerDocumentNumber.setValue('12345678');
    component.receiptForm.controls.customerName.setValue('Cliente de prueba');

    await component.createReceipt();

    expect(createMyReceipt).not.toHaveBeenCalled();
  });

  it('rejects invalid selection values and handles missing and unavailable orders', async () => {
    component.selectPaymentMethod({ target: { value: 'INVALID' } } as unknown as Event);
    expect(component.paymentMethod()).toBe('TARJETA_SIMULADA');
    component.selectPaymentMethod({ target: { value: 'PLIN_SIMULADO' } } as unknown as Event);
    expect(component.paymentMethod()).toBe('PLIN_SIMULADO');

    component.selectReceiptType({ target: { value: 'INVALID' } } as unknown as Event);
    expect(component.receiptTypeSelected()).toBe(false);
    component.selectReceiptType({ target: { value: 'BOLETA' } } as unknown as Event);
    component.selectDocumentType({ target: { value: 'INVALID' } } as unknown as Event);
    expect(component.receiptForm.controls.customerDocumentType.value).toBe('DNI');
    component.selectDocumentType({ target: { value: 'RUC' } } as unknown as Event);
    expect(component.receiptForm.controls.customerDocumentNumber.validator).not.toBeNull();

    orderId = null;
    await component.loadOrder();
    expect(component.errorMessage()).toContain('identificador');
    expect(getMyOrderById).not.toHaveBeenCalled();

    orderId = order.idOrder;
    getMyOrderById.mockRejectedValueOnce(new Error('order offline'));
    await component.loadOrder();
    expect(component.errorMessage()).toContain('order offline');
    expect(component.loading()).toBe(false);
    expect(component.isPendingPayment({ ...order, status: ' PENDIENTE PAGO ' })).toBe(true);
    expect(component.isPendingPayment(order)).toBe(false);
    expect(component.isPaid({ ...order, status: 'ENTREGADO' })).toBe(true);
    expect(component.isPaid({ ...order, status: 'CANCELADO' })).toBe(false);
  });

  it('simulates the selected payment method with approved, rejected, and pending outcomes', async () => {
    await component.loadOrder();
    component.selectPaymentMethod({ target: { value: 'YAPE_SIMULADO' } } as unknown as Event);

    await component.simulatePayment('APPROVED');
    expect(simulateMyOrderPayment).toHaveBeenCalledWith(order.idOrder, {
      paymentMethod: 'YAPE_SIMULADO',
      result: 'APPROVED'
    });
    expect(component.paymentMessage()).toContain('confirmado');
    expect(component.paying()).toBe(false);

    simulateMyOrderPayment.mockResolvedValueOnce({ status: 'RECHAZADO', amount: 118 });
    await component.simulatePayment('REJECTED');
    expect(component.paymentMessage()).toContain('rechazado');

    simulateMyOrderPayment.mockResolvedValueOnce({ status: 'PENDIENTE', amount: 118 });
    await component.simulatePayment('PENDING');
    expect(component.paymentMessage()).toContain('pendiente');

    simulateMyOrderPayment.mockRejectedValueOnce(new Error('payment unavailable'));
    await component.simulatePayment('APPROVED');
    expect(component.paymentMessage()).toContain('payment unavailable');
    expect(component.paying()).toBe(false);
  });

  it('creates and downloads a valid receipt and handles receipt API failures', async () => {
    await component.loadOrder();
    component.selectReceiptType({ target: { value: 'FACTURA' } } as unknown as Event);
    component.receiptForm.setValue({
      receiptType: 'FACTURA',
      customerDocumentType: 'RUC',
      customerDocumentNumber: '20123456789',
      customerName: ' Cliente de prueba ',
      customerAddress: ' '
    });
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:receipt');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    await component.createReceipt();

    expect(createMyReceipt).toHaveBeenCalledWith({
      idOrder: order.idOrder,
      receiptType: 'FACTURA',
      customerDocumentType: 'RUC',
      customerDocumentNumber: '20123456789',
      customerName: 'Cliente de prueba',
      customerAddress: undefined
    });
    expect(component.receipt()).toEqual(receipt);
    expect(component.receiptPreviewUrl()).not.toBeNull();

    await component.downloadReceipt();
    expect(click).toHaveBeenCalledOnce();
    expect(component.receiptDownloading()).toBe(false);
    component.ngOnDestroy();
    expect(revokeUrl).toHaveBeenCalledWith('blob:receipt');
    createUrl.mockRestore();
    revokeUrl.mockRestore();
    click.mockRestore();
  });

  it('reports receipt creation and preview failures and guards re-entrant actions', async () => {
    await component.loadOrder();
    component.selectReceiptType({ target: { value: 'BOLETA' } } as unknown as Event);
    component.receiptForm.setValue({
      receiptType: 'BOLETA',
      customerDocumentType: 'DNI',
      customerDocumentNumber: '12345678',
      customerName: 'Jane Doe',
      customerAddress: ''
    });
    createMyReceipt.mockRejectedValueOnce(new Error('receipt creation failed'));
    await component.createReceipt();
    expect(component.receiptError()).toContain('receipt creation failed');
    expect(component.receiptSubmitting()).toBe(false);

    component.receipt.set(receipt);
    downloadMyPdf.mockRejectedValueOnce(new Error('preview failed'));
    await component.viewReceipt();
    expect(component.receiptError()).toContain('preview failed');
    downloadMyPdf.mockRejectedValueOnce(new Error('download failed'));
    await component.downloadReceipt();
    expect(component.receiptError()).toContain('download failed');

    component.order.set(null);
    await component.simulatePayment('APPROVED');
    expect(simulateMyOrderPayment).not.toHaveBeenCalled();
  });
});

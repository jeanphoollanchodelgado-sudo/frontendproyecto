import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { Order } from '../../core/models/order.models';
import { Receipt } from '../../core/models/receipt.models';
import { OrderApiService } from '../../core/services/order-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { ReceiptManagementPageComponent } from './receipt-management-page';
import { vi } from 'vitest';

const order: Order = {
  idOrder: 'order-456',
  idCustomer: 'customer-789',
  customerName: 'Cliente de prueba',
  orderCode: 'PED-AB12CD34',
  orderDate: '2026-01-01T10:00:00Z',
  total: 118,
  subtotal: 100,
  igv: 18,
  status: 'Pagado',
  deliveryType: 'Recojo',
  deliveryAddress: null,
  notes: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

const receipt: Receipt = {
  idReceipt: 'receipt-123',
  idOrder: order.idOrder,
  receiptType: 'BOLETA',
  receiptNumber: 'B001-AB12CD34',
  customerDocumentType: 'DNI',
  customerDocumentNumber: '12345678',
  customerName: 'Cliente de prueba',
  customerAddress: 'Dirección de prueba',
  subtotal: 100,
  igv: 18,
  total: 118,
  issueDate: '2026-01-01T10:00:00Z',
  createdAt: '2026-01-01T10:00:00Z'
};

describe('ReceiptManagementPageComponent', () => {
  let fixture: ComponentFixture<ReceiptManagementPageComponent>;
  let receiptApi: Record<string, ReturnType<typeof vi.fn>>;
  let orderApi: Record<string, ReturnType<typeof vi.fn>>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    receiptApi = {
      getReceipts: vi.fn().mockResolvedValue([receipt]),
      getReceiptById: vi.fn().mockResolvedValue(receipt),
      downloadPdf: vi.fn().mockResolvedValue({
        blob: new Blob(['%PDF-demo'], { type: 'application/pdf' }),
        filename: `${receipt.receiptNumber}.pdf`
      })
    };
    orderApi = { getOrders: vi.fn().mockResolvedValue([order]) };
    addMessage = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ReceiptManagementPageComponent],
      providers: [
        { provide: ReceiptApiService, useValue: receiptApi },
        { provide: OrderApiService, useValue: orderApi },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ReceiptManagementPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance.loadData();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders receipt fields and the academic-document notice', () => {
    expect(fixture.nativeElement.textContent).toContain('B001-AB12CD34');
    expect(fixture.nativeElement.textContent).toContain('Cliente de prueba');
    expect(fixture.nativeElement.textContent).toContain('no son documentos tributarios electrónicos oficiales');
  });

  it('keeps the admin receipt screen read-only while exposing PDF actions', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Generar comprobante');
    expect(fixture.nativeElement.querySelector('button[title="Abrir PDF"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button[title="Descargar PDF"]')).not.toBeNull();
  });

  it('loads receipt detail using the real receipt identifier', async () => {
    await fixture.componentInstance.showDetails(receipt);
    fixture.detectChanges();
    expect(fixture.componentInstance.detailReceipt()).toEqual(receipt);
    expect(fixture.nativeElement.querySelector('.detail-banner')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Resumen de importes');
    expect(fixture.nativeElement.textContent).toContain('118.00');
  });

  it('searches by receipt and associated order fields', () => {
    const component = fixture.componentInstance;
    expect(component.orderCode(receipt.idOrder)).toBe(order.orderCode);
    expect(component.orderCode('unknown-order')).toBe('unknown-order');

    component.updateSearch({ target: { value: receipt.receiptNumber.toLowerCase() } } as unknown as Event);
    expect(component.filteredReceipts()).toEqual([receipt]);
    component.updateSearch({ target: { value: order.orderCode } } as unknown as Event);
    expect(component.filteredReceipts()).toEqual([receipt]);
    component.updateSearch({ target: { value: 'absent' } } as unknown as Event);
    expect(component.filteredReceipts()).toEqual([]);
    component.updateSearch({ target: { value: ' ' } } as unknown as Event);
    expect(component.filteredReceipts()).toEqual([receipt]);
  });

  it('handles independent receipt and order load failures and detail errors', async () => {
    receiptApi['getReceipts'].mockRejectedValueOnce(new Error('receipts unavailable'));
    orderApi['getOrders'].mockRejectedValueOnce(new Error('orders unavailable'));
    await fixture.componentInstance.loadData();
    expect(fixture.componentInstance.errorMessage()).toContain('receipts unavailable');
    expect(fixture.componentInstance.ordersError()).toContain('orders unavailable');
    expect(fixture.componentInstance.loading()).toBe(false);

    receiptApi['getReceiptById'].mockRejectedValueOnce(new Error('details unavailable'));
    await fixture.componentInstance.showDetails(receipt);
    expect(fixture.componentInstance.detailError()).toContain('details unavailable');
    expect(fixture.componentInstance.detailLoading()).toBe(false);
  });

  it('previews, closes, downloads, and revokes PDF object URLs', async () => {
    const component = fixture.componentInstance;
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:admin-receipt');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    await component.openPdfPreview(receipt);
    expect(component.pdfPreviewVisible()).toBe(true);
    expect(component.pdfPreviewUrl()).not.toBeNull();
    await component.openPdfPreview(receipt);
    expect(revokeUrl).toHaveBeenCalledWith('blob:admin-receipt');
    component.onPreviewVisibleChange(false);
    expect(component.pdfPreviewVisible()).toBe(false);
    expect(component.pdfPreviewUrl()).toBeNull();
    component.onPreviewVisibleChange(true);
    expect(component.pdfPreviewVisible()).toBe(true);

    await component.downloadPdf(receipt);
    expect(click).toHaveBeenCalledOnce();
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));
    expect(component.pdfLoadingId()).toBeNull();
    component.ngOnDestroy();

    createUrl.mockRestore();
    revokeUrl.mockRestore();
    click.mockRestore();
  });

  it('guards duplicate PDF requests and reports preview and download errors', async () => {
    const component = fixture.componentInstance;
    component.pdfLoadingId.set('another-receipt');
    await component.openPdfPreview(receipt);
    await component.downloadPdf(receipt);
    expect(receiptApi['downloadPdf']).not.toHaveBeenCalled();

    component.pdfLoadingId.set(null);
    receiptApi['downloadPdf'].mockRejectedValueOnce(new Error('preview unavailable'));
    await component.openPdfPreview(receipt);
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error', summary: 'No se pudo abrir el PDF' }));
    receiptApi['downloadPdf'].mockRejectedValueOnce(new Error('download unavailable'));
    await component.downloadPdf(receipt);
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error', summary: 'No se pudo descargar el PDF' }));
    expect(component.pdfLoadingId()).toBeNull();
  });
});

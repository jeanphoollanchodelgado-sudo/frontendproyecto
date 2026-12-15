import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { Order } from '../../core/models/order.models';
import { Receipt } from '../../core/models/receipt.models';
import { OrderApiService } from '../../core/services/order-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { ReceiptManagementPageComponent } from './receipt-management-page';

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
  let receiptApi: Pick<ReceiptApiService, 'getReceipts' | 'getReceiptById' | 'downloadPdf'>;
  let orderApi: Pick<OrderApiService, 'getOrders'>;

  beforeEach(async () => {
    receiptApi = {
      getReceipts: async () => [receipt],
      getReceiptById: async () => receipt,
      downloadPdf: async () => ({
        blob: new Blob(['%PDF-demo'], { type: 'application/pdf' }),
        filename: `${receipt.receiptNumber}.pdf`
      })
    };
    orderApi = { getOrders: async () => [order] };

    await TestBed.configureTestingModule({
      imports: [ReceiptManagementPageComponent],
      providers: [
        { provide: ReceiptApiService, useValue: receiptApi },
        { provide: OrderApiService, useValue: orderApi },
        { provide: MessageService, useValue: { add: () => undefined } }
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
});

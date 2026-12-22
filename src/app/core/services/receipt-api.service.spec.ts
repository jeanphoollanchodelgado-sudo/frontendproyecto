import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Receipt } from '../models/receipt.models';
import { ReceiptApiService } from './receipt-api.service';

const receipt: Receipt = {
  idReceipt: 'receipt-123',
  idOrder: 'order-456',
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

describe('ReceiptApiService', () => {
  let service: ReceiptApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ReceiptApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ReceiptApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists receipts and accepts an empty list', async () => {
    const result = service.getReceipts();
    httpTesting.expectOne('http://localhost:8080/api/receipt').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads one receipt through its dynamic ID endpoint', async () => {
    const result = service.getReceiptById(receipt.idReceipt);
    httpTesting.expectOne('http://localhost:8080/api/receipt/receipt-123').flush(receipt);
    await expect(result).resolves.toEqual(receipt);
  });

  it('creates a customer receipt through the owner-scoped endpoint', async () => {
    const result = service.createMyReceipt({
      idOrder: receipt.idOrder,
      receiptType: 'FACTURA',
      customerDocumentType: 'RUC',
      customerDocumentNumber: '20123456789',
      customerName: 'Empresa de prueba'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/receipt/me');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.total).toBeUndefined();
    request.flush({ ...receipt, receiptType: 'FACTURA' });
    await expect(result).resolves.toMatchObject({ receiptType: 'FACTURA' });
  });

  it('loads the customer receipt only from the owner-scoped order endpoint', async () => {
    const result = service.getMyReceiptByOrder(receipt.idOrder);
    httpTesting.expectOne('http://localhost:8080/api/receipt/me/order/order-456')
      .flush(receipt);
    await expect(result).resolves.toEqual(receipt);
  });

  it('downloads the backend PDF blob and reads its attachment filename', async () => {
    const pdfBlob = new Blob(['%PDF-demo'], { type: 'application/pdf' });
    const result = service.downloadPdf(receipt.idReceipt, receipt.receiptNumber);
    const request = httpTesting.expectOne(
      'http://localhost:8080/api/receipt/receipt-123/pdf'
    );
    expect(request.request.method).toBe('GET');
    request.flush(pdfBlob, {
      headers: new HttpHeaders({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="B001-AB12CD34.pdf"'
      })
    });

    await expect(result).resolves.toEqual({
      blob: pdfBlob,
      filename: 'B001-AB12CD34.pdf'
    });
  });

  it('downloads customer PDFs through the owner-scoped endpoint', async () => {
    const pdfBlob = new Blob(['%PDF-demo'], { type: 'application/pdf' });
    const result = service.downloadMyPdf(receipt.idReceipt, receipt.receiptNumber);
    httpTesting.expectOne(
      'http://localhost:8080/api/receipt/me/receipt-123/pdf'
    ).flush(pdfBlob, {
      headers: new HttpHeaders({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="B001-AB12CD34.pdf"'
      })
    });
    await expect(result).resolves.toMatchObject({
      filename: 'B001-AB12CD34.pdf'
    });
  });

  it('rejects a non-PDF response instead of presenting it as a valid document', async () => {
    const result = service.downloadPdf(receipt.idReceipt, receipt.receiptNumber);
    httpTesting.expectOne('http://localhost:8080/api/receipt/receipt-123/pdf')
      .flush(new Blob(['not a PDF'], { type: 'text/plain' }), {
        headers: new HttpHeaders({ 'Content-Type': 'text/plain' })
      });
    await expect(result).rejects.toThrow('El backend no devolvió un archivo PDF válido.');
  });
});

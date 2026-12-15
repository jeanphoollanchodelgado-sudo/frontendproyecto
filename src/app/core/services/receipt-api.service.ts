import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api } from '../../api/api';
import { apireceiptgetall } from '../../api/fn/receipt/apireceiptgetall';
import { apireceiptgetbyid } from '../../api/fn/receipt/apireceiptgetbyid';
import { apireceiptgetbyorder } from '../../api/fn/receipt/apireceiptgetbyorder';
import { Receipt, ReceiptCreateRequest, ReceiptPdf } from '../models/receipt.models';

@Injectable({ providedIn: 'root' })
export class ReceiptApiService {
  private readonly api = inject(Api);
  private readonly http = inject(HttpClient);

  async getReceipts(): Promise<Receipt[]> {
    const receipts = await this.api.invoke(apireceiptgetall);
    if (!Array.isArray(receipts) || !receipts.every(isReceipt)) {
      throw new Error('El backend no devolvió una lista de comprobantes válida.');
    }
    return receipts;
  }

  async getReceiptById(id: string): Promise<Receipt> {
    const receipt = await this.api.invoke(apireceiptgetbyid, { id });
    if (!isReceipt(receipt)) {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el comprobante.');
    }
    return receipt;
  }

  async getReceiptByOrder(idOrder: string): Promise<Receipt> {
    const receipt = await this.api.invoke(apireceiptgetbyorder, { idOrder });
    if (!isReceipt(receipt)) {
      throw new Error('El backend devolvió una respuesta inválida para el comprobante.');
    }
    return receipt;
  }

  async getMyReceiptByOrder(idOrder: string): Promise<Receipt> {
    const receipt = await firstValueFrom(this.http.get<unknown>(
      `${this.api.rootUrl}/api/receipt/me/order/${encodeURIComponent(idOrder)}`
    ));
    if (!isReceipt(receipt)) {
      throw new Error('El backend devolvió una respuesta inválida para el comprobante.');
    }
    return receipt;
  }

  async downloadPdf(idReceipt: string, receiptNumber: string): Promise<ReceiptPdf> {
    const url = `${this.api.rootUrl}/api/receipt/${encodeURIComponent(idReceipt)}/pdf`;
    return this.fetchPdf(url, receiptNumber);
  }

  async downloadMyPdf(idReceipt: string, receiptNumber: string): Promise<ReceiptPdf> {
    const url = `${this.api.rootUrl}/api/receipt/me/${encodeURIComponent(idReceipt)}/pdf`;
    return this.fetchPdf(url, receiptNumber);
  }

  private async fetchPdf(url: string, receiptNumber: string): Promise<ReceiptPdf> {
    const response = await firstValueFrom(this.http.get(url, {
      observe: 'response',
      responseType: 'blob'
    }));
    const blob = response.body;
    const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLocaleLowerCase()
      || blob?.type.toLocaleLowerCase();
    if (!blob || blob.size === 0 || contentType !== 'application/pdf') {
      throw new Error('El backend no devolvió un archivo PDF válido.');
    }

    return {
      blob,
      filename: this.readFilename(response.headers.get('content-disposition'), receiptNumber)
    };
  }

  async createMyReceipt(request: ReceiptCreateRequest): Promise<Receipt> {
    const receipt = await firstValueFrom(this.http.post<unknown>(
      `${this.api.rootUrl}/api/receipt/me`,
      request
    ));
    if (!isReceipt(receipt)) {
      throw new Error('El backend no confirmó la generación del comprobante.');
    }
    return receipt;
  }

  private readFilename(contentDisposition: string | null, receiptNumber: string): string {
    const match = contentDisposition?.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
    const encodedFilename = match?.[1];
    let filename = match?.[2] ?? `${receiptNumber}.pdf`;
    if (encodedFilename) {
      try {
        filename = decodeURIComponent(encodedFilename);
      } catch {
        filename = `${receiptNumber}.pdf`;
      }
    }
    filename = filename.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
    if (!filename) {
      filename = `${receiptNumber}.pdf`;
    }
    return /\.pdf$/i.test(filename) ? filename : `${filename}.pdf`;
  }
}

function isReceipt(value: unknown): value is Receipt {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const receipt = value as Record<string, unknown>;
  return typeof receipt['idReceipt'] === 'string'
    && typeof receipt['idOrder'] === 'string'
    && (receipt['receiptType'] === 'BOLETA' || receipt['receiptType'] === 'FACTURA')
    && typeof receipt['receiptNumber'] === 'string'
    && typeof receipt['customerDocumentType'] === 'string'
    && typeof receipt['customerDocumentNumber'] === 'string'
    && typeof receipt['customerName'] === 'string'
    && (typeof receipt['customerAddress'] === 'string' || receipt['customerAddress'] === null)
    && typeof receipt['subtotal'] === 'number'
    && typeof receipt['igv'] === 'number'
    && typeof receipt['total'] === 'number'
    && typeof receipt['issueDate'] === 'string'
    && typeof receipt['createdAt'] === 'string';
}

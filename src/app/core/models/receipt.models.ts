export type ReceiptType = 'BOLETA' | 'FACTURA';

export interface Receipt {
  idReceipt: string;
  idOrder: string;
  receiptType: ReceiptType;
  receiptNumber: string;
  customerDocumentType: string;
  customerDocumentNumber: string;
  customerName: string;
  customerAddress: string | null;
  subtotal: number;
  igv: number;
  total: number;
  issueDate: string;
  createdAt: string;
}

export interface ReceiptCreateRequest {
  idOrder: string;
  receiptType: ReceiptType;
  customerDocumentType: string;
  customerDocumentNumber: string;
  customerName: string;
  customerAddress?: string;
}

export interface ReceiptPdf {
  blob: Blob;
  filename: string;
}

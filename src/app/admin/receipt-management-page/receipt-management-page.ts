import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { Order } from '../../core/models/order.models';
import { Receipt } from '../../core/models/receipt.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { OrderApiService } from '../../core/services/order-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';
import { ReceiptDetailDialogComponent } from './receipt-detail-dialog';

@Component({
  selector: 'app-receipt-management-page',
  standalone: true,
  imports: [
    DatePipe,
    PenCurrencyPipe,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    LoadingIndicatorComponent,
    PageContainerComponent,
    ReceiptDetailDialogComponent
  ],
  templateUrl: './receipt-management-page.html',
  styleUrl: './receipt-management-page.css'
})
export class ReceiptManagementPageComponent implements OnInit, OnDestroy {
  private readonly receiptApi = inject(ReceiptApiService);
  private readonly orderApi = inject(OrderApiService);
  private readonly messageService = inject(MessageService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly receipts = signal<Receipt[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly ordersError = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly detailDialogVisible = signal(false);
  readonly detailLoading = signal(false);
  readonly detailError = signal<string | null>(null);
  readonly detailReceipt = signal<Receipt | null>(null);
  readonly pdfLoadingId = signal<string | null>(null);
  readonly pdfPreviewVisible = signal(false);
  readonly pdfPreviewUrl = signal<SafeResourceUrl | null>(null);

  private previewObjectUrl: string | null = null;

  readonly filteredReceipts = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.receipts();
    }

    return this.receipts().filter((receipt) =>
      [
        receipt.receiptNumber,
        receipt.idReceipt,
        receipt.idOrder,
        this.orderCode(receipt.idOrder),
        receipt.receiptType,
        receipt.customerName,
        receipt.customerDocumentType,
        receipt.customerDocumentNumber
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });

  ngOnInit(): void {
    void this.loadData();
  }

  ngOnDestroy(): void {
    this.revokePreviewObjectUrl();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    await this.refreshData();
    this.loading.set(false);
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  orderCode(idOrder: string): string {
    return this.orders().find((order) => order.idOrder === idOrder)?.orderCode ?? idOrder;
  }

  async showDetails(receipt: Receipt): Promise<void> {
    this.detailDialogVisible.set(true);
    this.detailLoading.set(true);
    this.detailError.set(null);
    this.detailReceipt.set(null);
    try {
      this.detailReceipt.set(await this.receiptApi.getReceiptById(receipt.idReceipt));
    } catch (error: unknown) {
      this.detailError.set(getApiErrorMessage(error, 'No se pudo consultar el comprobante.'));
    } finally {
      this.detailLoading.set(false);
    }
  }

  async downloadPdf(receipt: Receipt): Promise<void> {
    if (this.pdfLoadingId()) {
      return;
    }
    this.pdfLoadingId.set(receipt.idReceipt);
    try {
      const pdf = await this.receiptApi.downloadPdf(receipt.idReceipt, receipt.receiptNumber);
      const objectUrl = URL.createObjectURL(pdf.blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = pdf.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      this.messageService.add({
        severity: 'success',
        summary: 'Descarga iniciada',
        detail: `${pdf.filename} se descargó desde el backend.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo descargar el PDF',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.pdfLoadingId.set(null);
    }
  }

  async openPdfPreview(receipt: Receipt): Promise<void> {
    if (this.pdfLoadingId()) {
      return;
    }
    this.pdfLoadingId.set(receipt.idReceipt);
    try {
      const pdf = await this.receiptApi.downloadPdf(receipt.idReceipt, receipt.receiptNumber);
      this.revokePreviewObjectUrl();
      this.previewObjectUrl = URL.createObjectURL(pdf.blob);
      this.pdfPreviewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.previewObjectUrl));
      this.pdfPreviewVisible.set(true);
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo abrir el PDF',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.pdfLoadingId.set(null);
    }
  }

  closePdfPreview(): void {
    this.pdfPreviewVisible.set(false);
    this.pdfPreviewUrl.set(null);
    this.revokePreviewObjectUrl();
  }

  onPreviewVisibleChange(visible: boolean): void {
    if (!visible) {
      this.closePdfPreview();
    } else {
      this.pdfPreviewVisible.set(true);
    }
  }

  private async refreshData(): Promise<void> {
    const [receiptsResult, ordersResult] = await Promise.allSettled([
      this.receiptApi.getReceipts(),
      this.orderApi.getOrders()
    ]);
    if (receiptsResult.status === 'fulfilled') {
      this.receipts.set(receiptsResult.value);
      this.errorMessage.set(null);
    } else {
      this.errorMessage.set(getApiErrorMessage(receiptsResult.reason, 'No se pudieron cargar los comprobantes.'));
    }
    if (ordersResult.status === 'fulfilled') {
      this.orders.set(ordersResult.value);
      this.ordersError.set(null);
    } else {
      this.ordersError.set(getApiErrorMessage(ordersResult.reason, 'No se pudieron consultar los pedidos.'));
    }
    this.loading.set(false);
  }

  private revokePreviewObjectUrl(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}

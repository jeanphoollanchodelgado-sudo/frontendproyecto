import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Order } from '../../core/models/order.models';
import { OrderDetail } from '../../core/models/order-detail.models';
import { OrderPayment } from '../../core/models/order-payment.models';
import { Receipt } from '../../core/models/receipt.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { OrderApiService } from '../../core/services/order-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-order-management-page',
  standalone: true,
  imports: [
    DatePipe,
    PenCurrencyPipe,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    TagModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './order-management-page.html',
  styleUrl: './order-management-page.css'
})
export class OrderManagementPageComponent implements OnDestroy, OnInit {
  private readonly orderApi = inject(OrderApiService);
  private readonly receiptApi = inject(ReceiptApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private receiptPdfObjectUrl: string | null = null;

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly statusFilter = signal('TODOS');
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly orderError = signal<string | null>(null);
  readonly detailsError = signal<string | null>(null);
  readonly paymentError = signal<string | null>(null);
  readonly receiptError = signal<string | null>(null);
  readonly receipt = signal<Receipt | null>(null);
  readonly receiptDownloading = signal(false);
  readonly receiptViewing = signal(false);
  readonly receiptPreviewUrl = signal<SafeResourceUrl | null>(null);
  readonly statusUpdating = signal(false);
  readonly statusUpdateError = signal<string | null>(null);
  readonly selectedOrder = signal<Order | null>(null);
  readonly orderDetails = signal<OrderDetail[]>([]);
  readonly orderPayments = signal<OrderPayment[]>([]);
  readonly statuses = [
    { label: 'Todos los estados', value: 'TODOS' },
    { label: 'Pendiente de pago', value: 'PENDIENTE_PAGO' },
    { label: 'En preparación', value: 'EN_PREPARACION' },
    { label: 'Enviado', value: 'ENVIADO' },
    { label: 'Entregado', value: 'ENTREGADO' },
    { label: 'Cancelado', value: 'CANCELADO' }
  ];
  readonly filteredOrders = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    const filter = this.statusFilter();
    return this.orders().filter((order) => {
      const currentStatus = order.status?.trim().toUpperCase() ?? '';
      const normalizedStatus = ['PENDIENTE', 'PENDIENTE PAGO'].includes(currentStatus)
        ? 'PENDIENTE_PAGO'
        : currentStatus;
      const matchesStatus = filter === 'TODOS' || filter === normalizedStatus;
      const matchesSearch = !search || [
        order.orderCode,
        order.idOrder,
        order.customerName,
        order.idCustomer,
        order.status ?? '',
        order.paymentMethod ?? '',
        order.paymentStatus ?? ''
      ].join(' ').toLocaleLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  });

  ngOnInit(): void {
    void this.loadOrders();
  }

  ngOnDestroy(): void {
    this.clearReceiptPreview();
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      this.orders.set(await this.orderApi.getOrders());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar los pedidos.'));
    } finally {
      this.loading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  updateStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  async showDetails(order: Order): Promise<void> {
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    this.orderError.set(null);
    this.detailsError.set(null);
    this.paymentError.set(null);
    this.receiptError.set(null);
    this.statusUpdateError.set(null);
    this.receipt.set(null);
    this.clearReceiptPreview();
    this.selectedOrder.set(null);
    this.orderDetails.set([]);
    this.orderPayments.set([]);

    try {
      const currentOrder = await this.orderApi.getOrderById(order.idOrder);
      this.selectedOrder.set(currentOrder);
    } catch (error: unknown) {
      this.orderError.set(getApiErrorMessage(error, 'No se pudo consultar el pedido.'));
      this.detailsLoading.set(false);
      return;
    }

    const currentOrder = this.selectedOrder();
    if (!currentOrder) {
      this.orderError.set('El backend no devolvió un pedido válido.');
      this.detailsLoading.set(false);
      return;
    }

    const [detailsResult, paymentsResult, receiptResult] = await Promise.allSettled([
      this.orderApi.getOrderDetails(currentOrder.idOrder),
      this.orderApi.getOrderPayments(currentOrder.idOrder),
      this.receiptApi.getReceiptByOrder(currentOrder.idOrder)
    ]);

    if (detailsResult.status === 'fulfilled') {
      this.orderDetails.set(detailsResult.value);
    } else {
      this.detailsError.set(getApiErrorMessage(detailsResult.reason, 'No se pudieron cargar las líneas del pedido.'));
    }

    if (paymentsResult.status === 'fulfilled') {
      this.orderPayments.set(paymentsResult.value);
    } else {
      this.paymentError.set(getApiErrorMessage(paymentsResult.reason, 'No se pudo consultar el estado del pago.'));
    }
    if (receiptResult.status === 'fulfilled') {
      this.receipt.set(receiptResult.value);
    } else if (!(receiptResult.reason instanceof HttpErrorResponse)
        || receiptResult.reason.status !== 404) {
      this.receiptError.set(getApiErrorMessage(
        receiptResult.reason,
        'No se pudo consultar el comprobante.'
      ));
    }
    this.detailsLoading.set(false);
  }

  nextStatus(order: Order): 'ENVIADO' | 'ENTREGADO' | null {
    switch (order.status?.trim().toUpperCase()) {
      case 'EN_PREPARACION':
        return 'ENVIADO';
      case 'ENVIADO':
        return 'ENTREGADO';
      default:
        return null;
    }
  }

  async advanceStatus(order: Order): Promise<void> {
    const next = this.nextStatus(order);
    if (!next || this.statusUpdating()) {
      return;
    }
    this.statusUpdating.set(true);
    this.statusUpdateError.set(null);
    try {
      const updated = await this.orderApi.updateFulfillmentStatus(order.idOrder, next);
      this.orders.update((orders) => orders.map((candidate) =>
        candidate.idOrder === updated.idOrder ? updated : candidate
      ));
      this.selectedOrder.set(updated);
    } catch (error: unknown) {
      this.statusUpdateError.set(getApiErrorMessage(
        error,
        'No se pudo actualizar el estado de atención.'
      ));
    } finally {
      this.statusUpdating.set(false);
    }
  }

  async downloadReceipt(): Promise<void> {
    const currentReceipt = this.receipt();
    if (!currentReceipt || this.receiptDownloading()) {
      return;
    }
    this.receiptDownloading.set(true);
    this.receiptError.set(null);
    try {
      const pdf = await this.receiptApi.downloadPdf(
        currentReceipt.idReceipt,
        currentReceipt.receiptNumber
      );
      const url = URL.createObjectURL(pdf.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = pdf.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: unknown) {
      this.receiptError.set(getApiErrorMessage(error, 'No se pudo descargar el comprobante.'));
    } finally {
      this.receiptDownloading.set(false);
    }
  }

  async viewReceipt(): Promise<void> {
    const currentReceipt = this.receipt();
    if (!currentReceipt || this.receiptViewing()) {
      return;
    }
    this.receiptViewing.set(true);
    this.receiptError.set(null);
    try {
      const pdf = await this.receiptApi.downloadPdf(
        currentReceipt.idReceipt,
        currentReceipt.receiptNumber
      );
      this.clearReceiptPreview();
      this.receiptPdfObjectUrl = URL.createObjectURL(pdf.blob);
      this.receiptPreviewUrl.set(
        this.sanitizer.bypassSecurityTrustResourceUrl(this.receiptPdfObjectUrl)
      );
    } catch (error: unknown) {
      this.receiptError.set(getApiErrorMessage(error, 'No se pudo visualizar el comprobante.'));
    } finally {
      this.receiptViewing.set(false);
    }
  }

  private clearReceiptPreview(): void {
    if (this.receiptPdfObjectUrl) {
      URL.revokeObjectURL(this.receiptPdfObjectUrl);
      this.receiptPdfObjectUrl = null;
    }
    this.receiptPreviewUrl.set(null);
  }

  retryDetails(): void {
    const order = this.selectedOrder();
    if (order) {
      void this.showDetails(order);
    }
  }

  statusLabel(status: string | null): string {
    return status?.trim() || 'No informado';
  }

  statusSeverity(status: string | null): 'success' | 'warn' | 'secondary' {
    switch (status?.trim().toLocaleLowerCase()) {
      case 'en_preparacion':
      case 'enviado':
      case 'entregado':
        return 'success';
      case 'pendiente_pago':
      case 'pendiente':
        return 'warn';
      default:
        return 'secondary';
    }
  }

  paymentStatusSeverity(status: string): 'success' | 'warn' | 'danger' | 'secondary' {
    switch (status.trim().toLocaleLowerCase()) {
      case 'pagado':
      case 'approved':
        return 'success';
      case 'pendiente':
      case 'pendiente_pago':
        return 'warn';
      case 'rechazado':
      case 'rejected':
        return 'danger';
      default:
        return 'secondary';
    }
  }
}

import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MyOrder } from '../../core/models/order.models';
import { PaymentApiService } from '../../core/services/payment-api.service';
import { ClientPaymentSimulationRequest, SimulatedPaymentMethod } from '../../core/models/payment.models';
import { Receipt, ReceiptCreateRequest, ReceiptType } from '../../core/models/receipt.models';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { OrderApiService } from '../../core/services/order-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-order-detail-page',
  standalone: true,
  imports: [
    DatePipe,
    PenCurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './order-detail-page.html',
  styleUrl: './order-detail-page.css'
})
export class OrderDetailPageComponent implements OnDestroy, OnInit {
  private readonly orderApi = inject(OrderApiService);
  private readonly paymentApi = inject(PaymentApiService);
  private readonly receiptApi = inject(ReceiptApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private receiptPdfObjectUrl: string | null = null;

  readonly confirmation = this.route.snapshot.data['confirmation'] === true;
  readonly order = signal<MyOrder | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly paymentMethod = signal<SimulatedPaymentMethod>('TARJETA_SIMULADA');
  readonly paying = signal(false);
  readonly paymentMessage = signal<string | null>(null);
  readonly receipt = signal<Receipt | null>(null);
  readonly receiptError = signal<string | null>(null);
  readonly receiptTypeSelected = signal(false);
  readonly receiptSubmitting = signal(false);
  readonly receiptDownloading = signal(false);
  readonly receiptViewing = signal(false);
  readonly receiptPreviewUrl = signal<SafeResourceUrl | null>(null);

  readonly receiptForm = new FormGroup({
    receiptType: new FormControl<ReceiptType | ''>('', { nonNullable: true }),
    customerDocumentType: new FormControl('DNI', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    customerDocumentNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{8}$/)]
    }),
    customerName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)]
    }),
    customerAddress: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)]
    })
  });

  ngOnInit(): void {
    void this.loadOrder();
  }

  ngOnDestroy(): void {
    if (this.receiptPdfObjectUrl) {
      URL.revokeObjectURL(this.receiptPdfObjectUrl);
    }
  }

  async loadOrder(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('No se encontró el identificador del pedido.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      const currentOrder = await this.orderApi.getMyOrderById(id);
      this.order.set(currentOrder);
      if (this.isPaid(currentOrder)) {
        await this.loadReceipt(currentOrder.idOrder);
      }
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo consultar el pedido.'));
    } finally {
      this.loading.set(false);
    }
  }

  selectPaymentMethod(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'TARJETA_SIMULADA' || value === 'YAPE_SIMULADO' || value === 'PLIN_SIMULADO') {
      this.paymentMethod.set(value);
    }
  }

  selectReceiptType(event: Event): void {
    const type = (event.target as HTMLSelectElement).value;
    if (type !== 'BOLETA' && type !== 'FACTURA') {
      return;
    }
    this.receiptTypeSelected.set(true);
    this.receiptError.set(null);
    const controls = this.receiptForm.controls;
    controls.receiptType.setValue(type);
    const documentType = type === 'FACTURA' ? 'RUC' : 'DNI';
    controls.customerDocumentType.setValue(documentType);
    controls.customerDocumentNumber.reset('');
    controls.customerName.reset('');
    controls.customerAddress.reset('');
    controls.customerDocumentNumber.markAsPristine();
    controls.customerDocumentNumber.markAsUntouched();
    controls.customerName.markAsPristine();
    controls.customerName.markAsUntouched();
    controls.customerAddress.markAsPristine();
    controls.customerAddress.markAsUntouched();
    this.updateDocumentValidators(documentType);
  }

  selectDocumentType(event: Event): void {
    const type = (event.target as HTMLSelectElement).value;
    if (type !== 'DNI' && type !== 'RUC') {
      return;
    }
    this.receiptError.set(null);
    this.receiptForm.controls.customerDocumentType.setValue(type);
    this.receiptForm.controls.customerDocumentNumber.reset('');
    this.updateDocumentValidators(type);
  }

  async simulatePayment(result: ClientPaymentSimulationRequest['result']): Promise<void> {
    const currentOrder = this.order();
    if (!currentOrder || this.paying()) {
      return;
    }
    this.paying.set(true);
    this.paymentMessage.set(null);
    try {
      const payment = await this.paymentApi.simulateMyOrderPayment(
        currentOrder.idOrder,
        { paymentMethod: this.paymentMethod(), result }
      );
      this.paymentMessage.set(payment.status === 'PAGADO'
        ? `Pago simulado confirmado por ${payment.amount.toFixed(2)}.`
        : payment.status === 'RECHAZADO'
          ? 'El pago simulado fue rechazado; no se descontó stock.'
          : 'La operación quedó pendiente; no se descontó stock.');
      await this.loadOrder();
    } catch (error: unknown) {
      this.paymentMessage.set(getApiErrorMessage(error, 'No se pudo procesar el pago simulado.'));
    } finally {
      this.paying.set(false);
    }
  }

  async createReceipt(): Promise<void> {
    const currentOrder = this.order();
    const receiptType = this.receiptForm.controls.receiptType.value;
    if (!currentOrder
      || !this.receiptTypeSelected()
      || (receiptType !== 'BOLETA' && receiptType !== 'FACTURA')
      || this.receiptForm.invalid
      || this.receiptSubmitting()) {
      this.receiptForm.markAllAsTouched();
      return;
    }
    this.receiptSubmitting.set(true);
    this.receiptError.set(null);
    try {
      const values = this.receiptForm.getRawValue();
      const request: ReceiptCreateRequest = {
        idOrder: currentOrder.idOrder,
        receiptType,
        customerDocumentType: values.customerDocumentType,
        customerDocumentNumber: values.customerDocumentNumber.trim(),
        customerName: values.customerName.trim(),
        customerAddress: values.customerAddress.trim() || undefined
      };
      const issuedReceipt = await this.receiptApi.createMyReceipt(request);
      this.receipt.set(issuedReceipt);
      await this.loadReceiptPreview(issuedReceipt);
    } catch (error: unknown) {
      this.receiptError.set(getApiErrorMessage(error, 'No se pudo generar el comprobante.'));
    } finally {
      this.receiptSubmitting.set(false);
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
      const pdf = await this.receiptApi.downloadMyPdf(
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
    await this.loadReceiptPreview(currentReceipt);
    this.receiptViewing.set(false);
  }

  isPendingPayment(order: MyOrder): boolean {
    return ['PENDIENTE_PAGO', 'PENDIENTE', 'PENDIENTE PAGO']
      .includes(order.status.trim().toUpperCase());
  }

  isPaid(order: MyOrder): boolean {
    return ['EN_PREPARACION', 'ENVIADO', 'ENTREGADO', 'PAGADO']
      .includes(order.status.trim().toUpperCase());
  }

  private async loadReceipt(idOrder: string): Promise<void> {
    this.receiptError.set(null);
    try {
      this.receipt.set(await this.receiptApi.getMyReceiptByOrder(idOrder));
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.receipt.set(null);
        return;
      }
      this.receiptError.set(getApiErrorMessage(error, 'No se pudo consultar el comprobante.'));
    }
  }

  private async loadReceiptPreview(receipt: Receipt): Promise<void> {
    this.receiptError.set(null);
    try {
      const pdf = await this.receiptApi.downloadMyPdf(
        receipt.idReceipt,
        receipt.receiptNumber
      );
      if (this.receiptPdfObjectUrl) {
        URL.revokeObjectURL(this.receiptPdfObjectUrl);
      }
      this.receiptPdfObjectUrl = URL.createObjectURL(pdf.blob);
      this.receiptPreviewUrl.set(
        this.sanitizer.bypassSecurityTrustResourceUrl(this.receiptPdfObjectUrl)
      );
    } catch (error: unknown) {
      this.receiptError.set(getApiErrorMessage(
        error,
        'El comprobante fue generado, pero no se pudo cargar su vista previa.'
      ));
    }
  }

  private updateDocumentValidators(type: 'DNI' | 'RUC'): void {
    this.receiptForm.controls.customerDocumentNumber.setValidators([
      Validators.required,
      Validators.pattern(type === 'DNI' ? /^\d{8}$/ : /^\d{11}$/)
    ]);
    this.receiptForm.controls.customerDocumentNumber.updateValueAndValidity();
  }
}

import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Payment } from '../../core/models/payment.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { PaymentApiService } from '../../core/services/payment-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-payment-management-page',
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
  templateUrl: './payment-management-page.html',
  styleUrl: './payment-management-page.css'
})
export class PaymentManagementPageComponent implements OnInit {
  private readonly paymentApi = inject(PaymentApiService);

  readonly payments = signal<Payment[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsPayment = signal<Payment | null>(null);

  readonly filteredPayments = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.payments();
    }

    return this.payments().filter((payment) =>
      [
        payment.idPayment,
        payment.idOrder,
        payment.orderCode,
        payment.paymentMethod,
        payment.paymentProvider ?? '',
        payment.status,
        payment.reference ?? '',
        payment.transactionId ?? ''
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });

  ngOnInit(): void {
    void this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.payments.set(await this.paymentApi.getPayments());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar los pagos.'));
    } finally {
      this.loading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  async showDetails(payment: Payment): Promise<void> {
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    this.detailsError.set(null);
    this.detailsPayment.set(null);
    try {
      this.detailsPayment.set(await this.paymentApi.getPaymentById(payment.idPayment));
    } catch (error: unknown) {
      this.detailsError.set(getApiErrorMessage(error, 'No se pudo consultar el pago.'));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  paymentStatusSeverity(status: string): 'success' | 'warn' | 'danger' | 'secondary' {
    switch (status.trim().toLocaleLowerCase()) {
      case 'approved':
      case 'aprobado':
      case 'pagado':
        return 'success';
      case 'pendiente':
      case 'pending':
        return 'warn';
      case 'rechazado':
      case 'rejected':
        return 'danger';
      default:
        return 'secondary';
    }
  }

}

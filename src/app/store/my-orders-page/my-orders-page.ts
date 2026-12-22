import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MyOrder } from '../../core/models/order.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { OrderApiService } from '../../core/services/order-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-my-orders-page',
  standalone: true,
  imports: [DatePipe, PenCurrencyPipe, RouterLink, ButtonModule, LoadingIndicatorComponent, PageContainerComponent],
  templateUrl: './my-orders-page.html',
  styleUrl: './my-orders-page.css'
})
export class MyOrdersPageComponent implements OnInit {
  private readonly orderApi = inject(OrderApiService);

  readonly orders = signal<MyOrder[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    void this.loadOrders();
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.orders.set(await this.orderApi.getMyOrders());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar tus pedidos.'));
    } finally {
      this.loading.set(false);
    }
  }

  itemCount(order: MyOrder): number {
    return order.details.reduce((count, detail) => count + (detail.quantity ?? 0), 0);
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      PENDIENTE_PAGO: 'Pendiente de pago',
      EN_PREPARACION: 'En preparación',
      ENVIADO: 'Enviado',
      ENTREGADO: 'Entregado',
      CANCELADO: 'Cancelado'
    };
    return labels[status.toUpperCase()] ?? status.replaceAll('_', ' ').toLowerCase();
  }

  statusClass(status: string): string {
    const classes: Record<string, string> = {
      PENDIENTE_PAGO: 'status-pending',
      EN_PREPARACION: 'status-processing',
      ENVIADO: 'status-shipped',
      ENTREGADO: 'status-delivered',
      CANCELADO: 'status-cancelled'
    };
    return classes[status.toUpperCase()] ?? 'status-default';
  }
}

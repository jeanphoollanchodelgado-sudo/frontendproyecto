import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Customer } from '../../core/models/customer.models';
import { Order } from '../../core/models/order.models';
import { Payment } from '../../core/models/payment.models';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { Receipt } from '../../core/models/receipt.models';
import { StockMovement } from '../../core/models/stock-movement.models';
import { CustomerApiService } from '../../core/services/customer-api.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { OrderApiService } from '../../core/services/order-api.service';
import { PaymentApiService } from '../../core/services/payment-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { StockMovementApiService } from '../../core/services/stock-movement-api.service';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { paymentStatusLabel } from '../../shared/payment-status';

type DataSource =
  | 'products'
  | 'customers'
  | 'orders'
  | 'payments'
  | 'receipts'
  | 'variants'
  | 'movements';

interface Indicator {
  label: string;
  icon: string;
  value: string;
  description: string;
  source: DataSource;
  route: string;
}

interface StatusCount {
  label: string;
  count: number;
  percent: number;
}

interface SalesDay {
  key: string;
  label: string;
  amount: number;
  orderCount: number;
  barHeight: number;
}

interface ProductMovement {
  name: string;
  quantity: number;
}

const sourceLabels: Record<DataSource, string> = {
  products: 'Productos',
  customers: 'Clientes',
  orders: 'Pedidos',
  payments: 'Pagos',
  receipts: 'Comprobantes',
  variants: 'Variantes',
  movements: 'Movimientos de inventario'
};

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink, PageContainerComponent],
  templateUrl: './dashboard-page.html',
  styleUrls: [
    './dashboard-page.css',
    './dashboard-analytics.css',
    './dashboard-operations.css',
    './dashboard-responsive.css'
  ]
})
export class DashboardPageComponent implements OnInit {
  private readonly productApi = inject(ProductApiService);
  private readonly customerApi = inject(CustomerApiService);
  private readonly orderApi = inject(OrderApiService);
  private readonly paymentApi = inject(PaymentApiService);
  private readonly receiptApi = inject(ReceiptApiService);
  private readonly variantApi = inject(ProductVariantApiService);
  private readonly movementApi = inject(StockMovementApiService);

  readonly products = signal<Product[] | null>(null);
  readonly customers = signal<Customer[] | null>(null);
  readonly orders = signal<Order[] | null>(null);
  readonly payments = signal<Payment[] | null>(null);
  readonly receipts = signal<Receipt[] | null>(null);
  readonly variants = signal<ProductVariant[] | null>(null);
  readonly movements = signal<StockMovement[] | null>(null);
  readonly loading = signal(true);
  readonly loadErrors = signal<Partial<Record<DataSource, string>>>({});
  readonly lowStockThreshold = signal(5);
  readonly thresholdError = signal<string | null>(null);

  readonly errorEntries = computed(() =>
    (Object.entries(this.loadErrors()) as [DataSource, string][])
      .map(([source, message]) => ({ source: sourceLabels[source], message }))
  );

  readonly paidOrderSummary = computed(() => {
    const orders = this.orders();
    if (orders === null) {
      return null;
    }

    const paidOrders = orders.filter(isPaidOrder);
    const ordersWithAmount = paidOrders.filter(hasOrderTotal);

    return {
      count: paidOrders.length,
      amount: ordersWithAmount.reduce((sum, order) => sum + order.total, 0),
      missingAmountCount: paidOrders.length - ordersWithAmount.length
    };
  });

  readonly approvedPayments = computed(() =>
    (this.payments() ?? []).filter((payment) => isApprovedPayment(payment))
  );

  readonly activeVariants = computed(() =>
    (this.variants() ?? []).filter((variant) => normalizeStatus(variant.status) === 'ACTIVO')
  );

  readonly noStockVariants = computed(() =>
    this.activeVariants().filter((variant) =>
      typeof variant.stock === 'number' && Number.isFinite(variant.stock) && variant.stock <= 0
    )
  );

  readonly lowStockVariants = computed(() => {
    const threshold = this.lowStockThreshold();
    return this.activeVariants().filter((variant) =>
      typeof variant.stock === 'number' &&
      Number.isFinite(variant.stock) &&
      variant.stock > 0 &&
      variant.stock <= threshold
    );
  });

  readonly unknownStockCount = computed(() =>
    this.activeVariants().filter((variant) =>
      variant.stock === null || !Number.isFinite(variant.stock)
    ).length
  );

  readonly indicators = computed<Indicator[]>(() => {
    const products = this.products();
    const customers = this.customers();
    const orders = this.orders();
    const payments = this.payments();
    const receipts = this.receipts();
    const variants = this.variants();

    return [
      {
        label: 'Productos',
        icon: 'pi pi-tag',
        value: countLabel(products),
        description: 'Registros devueltos por el backend',
        source: 'products',
        route: '/admin/productos'
      },
      {
        label: 'Clientes',
        icon: 'pi pi-users',
        value: countLabel(customers),
        description: 'Registros devueltos por el backend',
        source: 'customers',
        route: '/admin/clientes'
      },
      {
        label: 'Pedidos',
        icon: 'pi pi-shopping-bag',
        value: countLabel(orders),
        description: 'Pedidos únicos registrados',
        source: 'orders',
        route: '/admin/pedidos'
      },
      {
        label: 'Pedidos pendientes',
        icon: 'pi pi-clock',
        value: orders === null ? '—' : formatCount(orders.filter(isPendingOrder).length),
        description: 'Estado Pendiente informado por el backend',
        source: 'orders',
        route: '/admin/pedidos'
      },
      {
        label: 'Pedidos pagados',
        icon: 'pi pi-check-circle',
        value: orders === null ? '—' : formatCount(orders.filter(isPaidOrder).length),
        description: 'Estado Pagado informado por el backend',
        source: 'orders',
        route: '/admin/pedidos'
      },
      {
        label: 'Pagos aprobados',
        icon: 'pi pi-credit-card',
        value: payments === null
          ? '—'
          : formatCount(uniqueById(payments.filter(isApprovedPayment), (payment) => payment.idPayment).length),
        description: 'Cantidad de pagos con estado APPROVED',
        source: 'payments',
        route: '/admin/pagos'
      },
      {
        label: 'Comprobantes emitidos',
        icon: 'pi pi-file-pdf',
        value: countLabel(receipts),
        description: 'Comprobantes devueltos por el backend',
        source: 'receipts',
        route: '/admin/comprobantes'
      },
      {
        label: 'Variantes sin stock',
        icon: 'pi pi-exclamation-circle',
        value: variants === null ? '—' : formatCount(this.noStockVariants().length),
        description: 'Variantes activas con stock igual o menor que cero',
        source: 'variants',
        route: '/admin/inventario'
      },
      {
        label: 'Variantes con stock bajo',
        icon: 'pi pi-exclamation-triangle',
        value: variants === null ? '—' : formatCount(this.lowStockVariants().length),
        description: `Criterio visual local: 1 a ${this.lowStockThreshold()} unidades`,
        source: 'variants',
        route: '/admin/inventario'
      }
    ];
  });

  readonly orderStatusCounts = computed(() => {
    const orders = this.orders();
    return orders === null ? null : buildStatusCounts(orders.map((order) => order.status));
  });

  readonly paymentStatusCounts = computed(() => {
    const payments = this.payments();
    return payments === null
      ? null
      : buildStatusCounts(payments.map((payment) => payment.status), paymentStatusLabel);
  });

  readonly salesTrend = computed(() => {
    const orders = this.orders();
    const payments = this.payments();
    if (orders === null || payments === null) {
      return null;
    }

    const approvedByOrder = new Map<string, Payment[]>();
    for (const payment of payments.filter(isApprovedPayment)) {
      const current = approvedByOrder.get(payment.idOrder) ?? [];
      current.push(payment);
      approvedByOrder.set(payment.idOrder, current);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      return { key: dateKey(date), amount: 0, orderCount: 0 };
    });
    const dayByKey = new Map(days.map((day) => [day.key, day]));

    for (const order of orders.filter(isPaidOrder)) {
      const matchingPayments = approvedByOrder.get(order.idOrder) ?? [];
      if (
        matchingPayments.length !== 1 ||
        typeof order.total !== 'number' ||
        !Number.isFinite(order.total) ||
        !matchingPayments[0].paymentDate
      ) {
        continue;
      }

      const paymentDate = new Date(matchingPayments[0].paymentDate);
      if (!Number.isFinite(paymentDate.getTime())) {
        continue;
      }

      const day = dayByKey.get(dateKey(paymentDate));
      if (day) {
        day.amount += order.total;
        day.orderCount += 1;
      }
    }

    const maxAmount = Math.max(...days.map((day) => day.amount), 0);
    return days.map((day) => ({
      ...day,
      label: new Date(`${day.key}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'short' }),
      barHeight: maxAmount === 0 ? 0 : Math.max(4, (day.amount / maxAmount) * 100)
    }));
  });

  readonly hasSalesTrend = computed(() =>
    this.salesTrend()?.some((day) => day.orderCount > 0) ?? false
  );

  readonly topSellingProducts = computed(() => {
    const movements = this.movements();
    if (movements === null) {
      return null;
    }

    const totals = new Map<string, number>();
    for (const movement of movements) {
      if (
        movement.movementType.trim().toUpperCase() !== 'SALE' ||
        typeof movement.quantity !== 'number' ||
        !Number.isFinite(movement.quantity) ||
        movement.quantity <= 0
      ) {
        continue;
      }
      totals.set(movement.productName, (totals.get(movement.productName) ?? 0) + movement.quantity);
    }

    return [...totals.entries()]
      .map(([name, quantity]): ProductMovement => ({ name, quantity }))
      .sort((left, right) => right.quantity - left.quantity)
      .slice(0, 5);
  });

  readonly recentOrders = computed(() =>
    this.orders() === null
      ? []
      : sortRecent(this.orders()!, (order) => order.orderDate ?? order.createdAt).slice(0, 5)
  );

  readonly recentPayments = computed(() =>
    this.payments() === null
      ? []
      : sortRecent(this.payments()!, (payment) => payment.paymentDate ?? payment.createdAt).slice(0, 5)
  );

  readonly recentMovements = computed(() =>
    this.movements() === null
      ? []
      : sortRecent(this.movements()!, (movement) => movement.movementDate ?? movement.createdAt).slice(0, 5)
  );

  readonly recentReceipts = computed(() =>
    this.receipts() === null
      ? []
      : sortRecent(this.receipts()!, (receipt) => receipt.issueDate ?? receipt.createdAt).slice(0, 5)
  );

  ngOnInit(): void {
    void this.loadDashboard();
  }

  async loadDashboard(): Promise<void> {
    this.loading.set(true);
    this.loadErrors.set({});

    const [
      productsResult,
      customersResult,
      ordersResult,
      paymentsResult,
      receiptsResult,
      variantsResult,
      movementsResult
    ] = await Promise.allSettled([
      this.productApi.getProducts(),
      this.customerApi.getCustomers(),
      this.orderApi.getOrders(),
      this.paymentApi.getPayments(),
      this.receiptApi.getReceipts(),
      this.variantApi.getVariants(),
      this.movementApi.getMovements()
    ]);

    const errors: Partial<Record<DataSource, string>> = {};
    this.products.set(readResult(productsResult, 'products', errors, (item) => item.idProduct));
    this.customers.set(readResult(customersResult, 'customers', errors, (item) => item.idCustomer));
    this.orders.set(readResult(ordersResult, 'orders', errors, (item) => item.idOrder));
    this.payments.set(readResult(paymentsResult, 'payments', errors, (item) => item.idPayment));
    this.receipts.set(readResult(receiptsResult, 'receipts', errors, (item) => item.idReceipt));
    this.variants.set(readResult(variantsResult, 'variants', errors, (item) => item.idProductVariant));
    this.movements.set(readResult(movementsResult, 'movements', errors, (item) => item.idStockMovement));
    this.loadErrors.set(errors);
    this.loading.set(false);
  }

  updateLowStockThreshold(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      this.thresholdError.set('No se pudo leer el umbral ingresado.');
      return;
    }

    const rawValue = event.target.value.trim();
    const value = Number(rawValue);
    if (!rawValue || !Number.isSafeInteger(value) || value < 1) {
      this.thresholdError.set('Ingresa un número entero mayor que cero.');
      return;
    }

    this.thresholdError.set(null);
    this.lowStockThreshold.set(value);
  }

  sourceError(source: DataSource): string | null {
    return this.loadErrors()[source] ?? null;
  }

  formatCount(value: number): string {
    return formatCount(value);
  }

  formatAmount(value: number | null): string {
    if (value === null || !Number.isFinite(value)) {
      return 'Importe no disponible';
    }
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  formatDate(value: string | null): string {
    if (!value) {
      return 'Fecha no disponible';
    }
    const date = new Date(value);
    return Number.isFinite(date.getTime())
      ? date.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
      : 'Fecha no disponible';
  }

  formatStatus(status: string | null): string {
    return formatStatusLabel(status);
  }
}

function readResult<T>(
  result: PromiseSettledResult<T[]>,
  source: DataSource,
  errors: Partial<Record<DataSource, string>>,
  idFor: (item: T) => string
): T[] | null {
  if (result.status === 'fulfilled') {
    return uniqueById(result.value, idFor);
  }

  errors[source] = getApiErrorMessage(
    result.reason,
    `No se pudieron cargar los datos de ${sourceLabels[source].toLocaleLowerCase()}.`
  );
  return null;
}

function uniqueById<T>(items: readonly T[], idFor: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const id = idFor(item);
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}

function normalizeStatus(status: string | null): string {
  return status?.trim().toUpperCase() ?? '';
}

function isPaidOrder(order: Order): boolean {
  return normalizeStatus(order.status) === 'PAGADO';
}

function isPendingOrder(order: Order): boolean {
  const status = normalizeStatus(order.status);
  return status === 'PENDIENTE' || status === 'PENDIENTE_PAGO';
}

function hasOrderTotal(order: Order): order is Order & { total: number } {
  return typeof order.total === 'number' && Number.isFinite(order.total);
}

function isApprovedPayment(payment: Payment): boolean {
  return normalizeStatus(payment.status) === 'APPROVED';
}

function countLabel(records: readonly unknown[] | null): string {
  return records === null ? '—' : formatCount(records.length);
}

function formatCount(value: number): string {
  return new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 }).format(value);
}

function formatStatusLabel(status: string | null): string {
  const rawStatus = status?.trim();
  if (!rawStatus) {
    return 'Estado no informado';
  }
  const normalized = rawStatus.toUpperCase();
  const labels: Record<string, string> = {
    PENDIENTE: 'Pendiente',
    PENDIENTE_PAGO: 'Pendiente de pago',
    EN_PREPARACION: 'En preparación',
    ENVIADO: 'Enviado',
    ENTREGADO: 'Entregado',
    CANCELADO: 'Cancelado',
    PAGADO: 'Pagado',
    APPROVED: 'Aprobado',
    REJECTED: 'Rechazado',
    FAILED: 'Fallido'
  };
  return labels[normalized] ?? rawStatus.replaceAll('_', ' ');
}

function buildStatusCounts(
  statuses: Array<string | null>,
  labelForStatus: (status: string | null) => string = formatStatusLabel
): StatusCount[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const status of statuses) {
    const rawLabel = status?.trim();
    if (!rawLabel) {
      continue;
    }
    const label = labelForStatus(rawLabel);
    const key = label.toLocaleUpperCase();
    const current = counts.get(key);
    if (current) {
      current.count += 1;
    } else {
      counts.set(key, { label, count: 1 });
    }
  }

  const total = [...counts.values()].reduce((sum, item) => sum + item.count, 0);
  return [...counts.values()]
    .map(({ label, count }) => ({
      label,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0
    }))
    .sort((left, right) => right.count - left.count);
}

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function sortRecent<T>(items: readonly T[], dateFor: (item: T) => string | null): T[] {
  return [...items].sort((left, right) => {
    const leftDate = dateFor(left);
    const rightDate = dateFor(right);
    return timestamp(rightDate) - timestamp(leftDate);
  });
}

function timestamp(value: string | null): number {
  if (!value) {
    return 0;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

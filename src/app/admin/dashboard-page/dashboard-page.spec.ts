import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Customer } from '../../core/models/customer.models';
import { Order } from '../../core/models/order.models';
import { Payment } from '../../core/models/payment.models';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { Receipt } from '../../core/models/receipt.models';
import { StockMovement } from '../../core/models/stock-movement.models';
import { CustomerApiService } from '../../core/services/customer-api.service';
import { OrderApiService } from '../../core/services/order-api.service';
import { PaymentApiService } from '../../core/services/payment-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { ReceiptApiService } from '../../core/services/receipt-api.service';
import { StockMovementApiService } from '../../core/services/stock-movement-api.service';
import { DashboardPageComponent } from './dashboard-page';

const paidOrder: Order = {
  idOrder: 'order-paid',
  idCustomer: 'customer-1',
  customerName: 'Cliente',
  orderCode: 'PED-PAGADO',
  orderDate: '2026-01-01T10:00:00Z',
  total: 100,
  subtotal: 84.75,
  igv: 15.25,
  status: 'Pagado',
  deliveryType: 'Recojo',
  deliveryAddress: null,
  notes: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

const pendingOrder: Order = {
  ...paidOrder,
  idOrder: 'order-pending',
  orderCode: 'PED-PENDIENTE',
  total: 50,
  status: 'PENDIENTE_PAGO'
};

const approvedPayment: Payment = {
  idPayment: 'payment-approved',
  idOrder: paidOrder.idOrder,
  orderCode: paidOrder.orderCode,
  paymentMethod: 'Simulación académica',
  paymentProvider: 'Simulador académico',
  amount: 999,
  paymentDate: null,
  status: 'APPROVED',
  reference: null,
  transactionId: 'SIM-test',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let productApi: Pick<ProductApiService, 'getProducts'>;
  let customerApi: Pick<CustomerApiService, 'getCustomers'>;
  let orderApi: Pick<OrderApiService, 'getOrders'>;
  let paymentApi: Pick<PaymentApiService, 'getPayments'>;
  let receiptApi: Pick<ReceiptApiService, 'getReceipts'>;
  let variantApi: Pick<ProductVariantApiService, 'getVariants'>;
  let movementApi: Pick<StockMovementApiService, 'getMovements'>;

  beforeEach(async () => {
    const products: Product[] = [];
    const customers: Customer[] = [];
    const receipts: Receipt[] = [];
    const movements: StockMovement[] = [];
    const variants: ProductVariant[] = [
      {
        idProductVariant: 'variant-zero',
        idProduct: 'product-1',
        productName: 'Modelo',
        size: 38,
        color: 'Negro',
        barcode: null,
        stock: 0,
        status: 'Activo',
        createdAt: null,
        updatedAt: null
      },
      {
        idProductVariant: 'variant-low',
        idProduct: 'product-1',
        productName: 'Modelo',
        size: 39,
        color: 'Negro',
        barcode: null,
        stock: 4,
        status: 'Activo',
        createdAt: null,
        updatedAt: null
      },
      {
        idProductVariant: 'variant-inactive',
        idProduct: 'product-1',
        productName: 'Modelo',
        size: 40,
        color: 'Negro',
        barcode: null,
        stock: 0,
        status: 'Inactivo',
        createdAt: null,
        updatedAt: null
      }
    ];

    productApi = { getProducts: async () => products };
    customerApi = { getCustomers: async () => customers };
    orderApi = { getOrders: async () => [paidOrder, { ...paidOrder }, pendingOrder] };
    paymentApi = { getPayments: async () => [approvedPayment] };
    receiptApi = { getReceipts: async () => receipts };
    variantApi = { getVariants: async () => variants };
    movementApi = { getMovements: async () => movements };

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        { provide: ProductApiService, useValue: productApi },
        { provide: CustomerApiService, useValue: customerApi },
        { provide: OrderApiService, useValue: orderApi },
        { provide: PaymentApiService, useValue: paymentApi },
        { provide: ReceiptApiService, useValue: receiptApi },
        { provide: ProductVariantApiService, useValue: variantApi },
        { provide: StockMovementApiService, useValue: movementApi }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('calculates income once per paid order and keeps approved payments as a separate count', () => {
    const component = fixture.componentInstance;

    expect(component.paidOrderSummary()).toEqual({
      count: 1,
      amount: 100,
      missingAmountCount: 0
    });
    expect(component.indicators().find((item) => item.label === 'Pagos aprobados')?.value).toBe('1');
    expect(component.indicators().find((item) => item.label === 'Pedidos pagados')?.value).toBe('1');
    expect(component.indicators().find((item) => item.label === 'Pedidos pendientes')?.value).toBe('1');
    expect(component.orderStatusCounts()?.find((item) => item.label === 'Pendiente de pago')?.count).toBe(1);
  });

  it('formats backend status codes as readable Spanish labels', () => {
    expect(fixture.componentInstance.formatStatus('EN_PREPARACION')).toBe('En preparación');
    expect(fixture.componentInstance.formatStatus('APPROVED')).toBe('Aprobado');
    expect(fixture.componentInstance.formatStatus(null)).toBe('Estado no informado');
  });

  it('groups equivalent payment statuses under one Spanish label', () => {
    const component = fixture.componentInstance;
    component.payments.set([
      approvedPayment,
      { ...approvedPayment, idPayment: 'payment-paid', status: 'PAGADO' }
    ]);

    expect(component.paymentStatusCounts()).toEqual([
      { label: 'Pagado', count: 2, percent: 100 }
    ]);
  });

  it('alerts only for active variants and applies the configurable local threshold', () => {
    const component = fixture.componentInstance;

    expect(component.noStockVariants().map((variant) => variant.idProductVariant)).toEqual(['variant-zero']);
    expect(component.lowStockVariants().map((variant) => variant.idProductVariant)).toEqual(['variant-low']);
    expect(component.unknownStockCount()).toBe(0);
  });

  it('shows a service error and does not present unavailable product data as zero', async () => {
    productApi.getProducts = async () => {
      throw new Error('Backend no disponible');
    };

    await fixture.componentInstance.loadDashboard();
    fixture.detectChanges();

    expect(fixture.componentInstance.products()).toBeNull();
    expect(fixture.componentInstance.sourceError('products')).toContain('Backend no disponible');
    expect(fixture.componentInstance.indicators().find((item) => item.label === 'Productos')?.value).toBe('—');
  });
});

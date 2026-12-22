import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MyOrder } from '../../core/models/order.models';
import { OrderApiService } from '../../core/services/order-api.service';
import { MyOrdersPageComponent } from './my-orders-page';

const order: MyOrder = {
  idOrder: 'order-1',
  orderCode: 'PED-123456',
  orderDate: '2026-12-09T12:00:00',
  total: 280,
  subtotal: 237.29,
  igv: 42.71,
  status: 'EN_PREPARACION',
  deliveryType: 'DELIVERY',
  deliveryAddress: null,
  notes: null,
  details: [{
    idOrderDetail: 'detail-1',
    idOrder: 'order-1',
    idProductVariant: 'variant-1',
    productName: 'Zapatilla urbana',
    size: 24,
    color: 'Blanco',
    quantity: 2,
    unitPrice: 140,
    subtotal: 280,
    createdAt: null,
    updatedAt: null
  }]
};

describe('MyOrdersPageComponent', () => {
  let fixture: ComponentFixture<MyOrdersPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyOrdersPageComponent],
      providers: [
        provideRouter([]),
        { provide: OrderApiService, useValue: { getMyOrders: vi.fn().mockResolvedValue([order]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MyOrdersPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('shows a readable status label and structured order summary', () => {
    const card = fixture.nativeElement.querySelector('.order-card') as HTMLElement;

    expect(card.querySelector('.order-status')?.textContent?.trim()).toBe('En preparación');
    expect(card.querySelector('.order-status')?.classList.contains('status-processing')).toBe(true);
    expect(card.querySelector('.order-card-facts')?.textContent).toContain('Artículos');
    expect(card.querySelector('.order-card-facts')?.textContent).toContain('S/');
  });

  it('provides Spanish labels and a neutral style for unknown statuses', () => {
    expect(fixture.componentInstance.statusLabel('PENDIENTE_PAGO')).toBe('Pendiente de pago');
    expect(fixture.componentInstance.statusClass('NUEVO_ESTADO')).toBe('status-default');
  });
});

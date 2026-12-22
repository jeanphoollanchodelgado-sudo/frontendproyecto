import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Payment } from '../../core/models/payment.models';
import { PaymentApiService } from '../../core/services/payment-api.service';
import { PaymentManagementPageComponent } from './payment-management-page';

const payment: Payment = {
  idPayment: 'payment-456',
  idOrder: 'order-123',
  orderCode: 'PED-AB12CD34',
  paymentMethod: 'Simulación académica',
  paymentProvider: 'Simulador académico',
  amount: 118,
  paymentDate: null,
  status: 'Rechazado',
  reference: null,
  transactionId: 'SIM-test',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z'
};

describe('PaymentManagementPageComponent', () => {
  let fixture: ComponentFixture<PaymentManagementPageComponent>;
  let paymentApi: Pick<PaymentApiService, 'getPayments' | 'getPaymentById'>;

  beforeEach(async () => {
    paymentApi = {
      getPayments: async () => [payment],
      getPaymentById: async () => payment
    };

    await TestBed.configureTestingModule({
      imports: [PaymentManagementPageComponent],
      providers: [{ provide: PaymentApiService, useValue: paymentApi }]
    }).compileComponents();

    fixture = TestBed.createComponent(PaymentManagementPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance.loadData();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders payment details without exposing payment simulation actions to admins', () => {
    expect(fixture.nativeElement.textContent).toContain('payment-456');
    expect(fixture.nativeElement.textContent).toContain('PED-AB12CD34');
    expect(fixture.nativeElement.textContent).not.toContain('Nueva simulación');
    expect(fixture.nativeElement.textContent).not.toContain('Simular pago');
    expect(fixture.componentInstance.paymentStatusLabel('APPROVED')).toBe('Pagado');
    expect(fixture.componentInstance.paymentStatusLabel('PAGADO')).toBe('Pagado');
    expect(fixture.componentInstance.paymentStatusLabel('PENDIENTE')).toBe('Pendiente');
  });

  it('loads payment detail from the API by payment identifier', async () => {
    await fixture.componentInstance.showDetails(payment);
    expect(fixture.componentInstance.detailsPayment()).toEqual(payment);
  });

});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartDetailResponse } from '../../core/models/cart.models';
import { CheckoutSummary } from '../../core/models/order.models';
import { CartSessionService } from '../../core/services/cart-session.service';
import { OrderApiService } from '../../core/services/order-api.service';
import { CheckoutPageComponent } from './checkout-page';
import { vi } from 'vitest';

const line: CartDetailResponse = {
  idCartDetail: 'detail-1',
  idProduct: 'product-1',
  productName: 'Runner',
  imageUrl: null,
  idProductVariant: 'variant-1',
  size: 38,
  color: 'Black',
  barcode: null,
  availableStock: 4,
  quantity: 1,
  unitPrice: 70,
  subtotal: 70
};

const summary: CheckoutSummary = {
  firstName: ' Jane ',
  surName: ' Doe ',
  documentType: 'DNI',
  documentNumber: '12345678',
  phone: '999111222',
  address: 'Street 1',
  details: [line],
  subtotal: 59.32,
  igv: 10.68,
  total: 70
};

describe('CheckoutPageComponent', () => {
  let fixture: ComponentFixture<CheckoutPageComponent>;
  let component: CheckoutPageComponent;
  let getCheckoutSummary: ReturnType<typeof vi.fn>;
  let createMyOrder: ReturnType<typeof vi.fn>;
  let resetCart: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    getCheckoutSummary = vi.fn().mockResolvedValue(summary);
    createMyOrder = vi.fn().mockResolvedValue({ idOrder: 'order-1' });
    resetCart = vi.fn();
    await TestBed.configureTestingModule({
      imports: [CheckoutPageComponent],
      providers: [
        provideRouter([]),
        { provide: OrderApiService, useValue: { getCheckoutSummary, createMyOrder } },
        { provide: CartSessionService, useValue: { reset: resetCart } },
      ]
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(CheckoutPageComponent);
    component = fixture.componentInstance;
  });

  function enterValidForm(): void {
    component.form.setValue({
      firstName: ' Jane ',
      surName: ' Doe ',
      documentType: ' DNI ',
      documentNumber: ' 12345678 ',
      phone: ' 999111222 ',
      deliveryType: ' Collect ',
      deliveryAddress: ' Street 1 ',
      deliveryReference: ' Near park '
    });
  }

  it('loads the checkout summary into the form and reports errors', async () => {
    await component.loadSummary();
    expect(component.summary()).toEqual(summary);
    expect(component.form.controls.firstName.value).toBe(' Jane ');
    expect(component.loading()).toBe(false);

    getCheckoutSummary.mockRejectedValueOnce(new Error('checkout unavailable'));
    await component.loadSummary();
    expect(component.errorMessage()).toContain('checkout unavailable');
    expect(component.loading()).toBe(false);
  });

  it('detects partial document details and refuses incomplete submissions', async () => {
    await component.loadSummary();
    component.form.controls.documentNumber.setValue('');
    expect(component.documentPairInvalid()).toBe(true);

    component.form.controls.documentType.setValue('');
    expect(component.documentPairInvalid()).toBe(false);
    component.form.controls.firstName.setValue('');
    await component.submit();

    expect(createMyOrder).not.toHaveBeenCalled();
    expect(component.submitted()).toBe(true);
    expect(component.form.controls.firstName.touched).toBe(true);
  });

  it('shows required messages as soon as empty fields lose focus', async () => {
    await component.loadSummary();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    component.form.controls.firstName.setValue('');
    component.form.controls.firstName.markAsTouched();
    component.form.controls.surName.setValue('');
    component.form.controls.surName.markAsTouched();
    component.form.controls.phone.setValue('');
    component.form.controls.phone.markAsTouched();
    component.form.controls.deliveryAddress.setValue('');
    component.form.controls.deliveryAddress.markAsTouched();
    component.form.controls.documentType.setValue('DNI');
    component.form.controls.documentNumber.setValue('');
    component.updateDocumentNumberValidators();
    component.form.controls.documentNumber.markAsTouched();
    fixture.detectChanges();

    const formText = fixture.nativeElement.querySelector('form')?.textContent ?? '';
    expect(component.submitted()).toBe(false);
    expect(formText).toContain('Ingresa tus nombres.');
    expect(formText).toContain('Ingresa tus apellidos.');
    expect(formText).toContain('Ingresa un teléfono.');
    expect(formText).toContain('Ingresa el número de documento.');
    expect(formText).toContain('Ingresa la dirección de entrega.');
  });

  it('offers clear document and delivery choices with matching number validation', async () => {
    await component.loadSummary();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const documentType = fixture.nativeElement.querySelector('#checkout-document-type') as HTMLSelectElement;
    const deliveryType = fixture.nativeElement.querySelector('#checkout-delivery-type') as HTMLSelectElement;
    expect(Array.from(documentType.options).map((option) => option.value)).toEqual(['', 'DNI', 'RUC']);
    expect(deliveryType.value).toBe('Entrega a domicilio');
    expect(Array.from(deliveryType.options).map((option) => option.value)).toEqual(['Entrega a domicilio']);

    component.form.controls.documentType.setValue('DNI');
    component.updateDocumentNumberValidators();
    component.form.controls.documentNumber.setValue('123456789');
    expect(component.documentNumberError()).toBe('El DNI debe tener exactamente 8 dígitos.');
    component.form.controls.documentNumber.setValue('1234567');
    expect(component.form.controls.documentNumber.invalid).toBe(true);
    component.form.controls.documentNumber.setValue('12345678');
    expect(component.form.controls.documentNumber.valid).toBe(true);

    component.form.controls.documentType.setValue('RUC');
    component.updateDocumentNumberValidators();
    component.form.controls.documentNumber.setValue('123456789012');
    expect(component.documentNumberError()).toBe('El RUC debe tener exactamente 11 dígitos.');
    component.form.controls.documentNumber.setValue('12345678901');
    expect(component.form.controls.documentNumber.valid).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('DNI: 8 dígitos; RUC: 11.');
  });

  it('normalizes and submits checkout details, then clears and navigates', async () => {
    await component.loadSummary();
    enterValidForm();

    await component.submit();

    expect(createMyOrder).toHaveBeenCalledWith({
      firstName: 'Jane',
      surName: 'Doe',
      documentType: 'DNI',
      documentNumber: '12345678',
      phone: '999111222',
      deliveryType: 'Collect',
      deliveryAddress: 'Street 1',
      deliveryReference: 'Near park'
    });
    expect(resetCart).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['/pedido-confirmado', 'order-1'], { replaceUrl: true });
    expect(component.submitting()).toBe(false);
  });

  it('handles empty carts, missing summaries, and create failures', async () => {
    component.summary.set({ ...summary, details: [] });
    enterValidForm();
    await component.submit();
    expect(createMyOrder).not.toHaveBeenCalled();

    component.summary.set(summary);
    createMyOrder.mockRejectedValueOnce(new Error('stock changed'));
    await component.submit();
    expect(component.errorMessage()).toContain('stock changed');
    expect(component.submitting()).toBe(false);

    component.summary.set(null);
    await component.submit();
    expect(createMyOrder).toHaveBeenCalledOnce();
  });
});

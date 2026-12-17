import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { vi } from 'vitest';
import { CartDetailResponse } from '../../core/models/cart.models';
import { CartSessionService } from '../../core/services/cart-session.service';
import { CartPageComponent } from './cart-page';

const line: CartDetailResponse = {
  idCartDetail: 'detail-1',
  idProduct: 'product-1',
  productName: 'Runner',
  imageUrl: null,
  idProductVariant: 'variant-1',
  size: 38,
  color: 'Black',
  barcode: null,
  availableStock: 5,
  quantity: 2,
  unitPrice: 40,
  subtotal: 80
};

describe('CartPageComponent', () => {
  let fixture: ComponentFixture<CartPageComponent>;
  let component: CartPageComponent;
  let cart: {
    details: ReturnType<typeof signal<CartDetailResponse[]>>;
    total: ReturnType<typeof vi.fn>;
    itemCount: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
    updateQuantity: ReturnType<typeof vi.fn>;
    removeItem: ReturnType<typeof vi.fn>;
    clear: ReturnType<typeof vi.fn>;
  };
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    cart = {
      details: signal([line]),
      total: vi.fn(() => 80),
      itemCount: vi.fn(() => 2),
      load: vi.fn().mockResolvedValue(undefined),
      updateQuantity: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined)
    };
    confirmations = [];
    addMessage = vi.fn();

    await TestBed.configureTestingModule({
      imports: [CartPageComponent],
      providers: [
        provideRouter([]),
        { provide: CartSessionService, useValue: cart },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CartPageComponent);
    component = fixture.componentInstance;
  });

  it('loads the cart and resets loading and error state', async () => {
    component.errorMessage.set('old error');

    await component.loadCart();

    expect(cart.load).toHaveBeenCalledOnce();
    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBeNull();
    expect(component.total()).toBe(80);
    expect(component.itemCount()).toBe(2);
  });

  it('shows an error after load failure and retries', async () => {
    cart.load.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);

    await component.loadCart();
    expect(component.errorMessage()).toContain('offline');

    component.retry();
    await vi.waitFor(() => expect(cart.load).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(component.loading()).toBe(false));
    expect(component.errorMessage()).toBeNull();
  });

  it('restores the previous input quantity and warns when update fails', async () => {
    cart.updateQuantity.mockRejectedValue(new Error('stock changed'));
    const inputEvent = { target: { value: '4' } } as unknown as Event;

    await component.changeQuantity(line, inputEvent);

    expect(cart.updateQuantity).toHaveBeenCalledWith('detail-1', 4);
    expect((inputEvent.target as HTMLInputElement).value).toBe('2');
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'warn' }));
  });

  it('runs remove and clear actions only after confirmation', async () => {
    component.confirmRemove(line);
    expect(confirmations[0].header).toBe('Quitar artículo');
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(cart.removeItem).toHaveBeenCalledWith('detail-1'));

    component.confirmClear();
    expect(confirmations[1].header).toBe('Vaciar carrito');
    confirmations[1].accept?.();
    await vi.waitFor(() => expect(cart.clear).toHaveBeenCalledOnce());
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));
  });

  it('reports remove and clear errors and delegates product images', async () => {
    cart.removeItem.mockRejectedValueOnce(new Error('delete failed'));
    cart.clear.mockRejectedValueOnce(new Error('clear failed'));
    component.confirmRemove(line);
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(addMessage).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'No se pudo quitar el artículo' })
    ));

    component.confirmClear();
    confirmations[1].accept?.();
    await vi.waitFor(() => expect(addMessage).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'No se pudo vaciar el carrito' })
    ));
    expect(component.imageSource(null)).toBe('/shoe-hero.svg');

    const image = document.createElement('img');
    component.replaceBrokenImage({ currentTarget: image } as unknown as Event);
    expect(image.src).toContain('/shoe-hero.svg');
  });
});

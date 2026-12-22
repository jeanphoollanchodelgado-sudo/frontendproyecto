import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { CartDetailResponse } from '../../core/models/cart.models';
import { KeycloakService } from '../../core/services/keycloak.service';
import { CartSessionService } from '../../core/services/cart-session.service';
import { AddToCartComponent } from './add-to-cart';

const product: Product = {
  idProduct: 'product-1',
  name: 'Zapatilla urbana',
  description: null,
  salePrice: 280,
  imageUrl: null,
  status: 'ACTIVE'
};

const variant: ProductVariant = {
  idProductVariant: 'variant-1',
  idProduct: product.idProduct,
  productName: product.name,
  size: 24,
  color: 'Blanco',
  barcode: null,
  stock: 3,
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

const soldOutVariant: ProductVariant = {
  ...variant,
  idProductVariant: 'variant-sold-out',
  size: 25,
  stock: 0
};

const blueVariant: ProductVariant = {
  ...variant,
  idProductVariant: 'variant-blue',
  size: 26,
  color: 'Azul',
  stock: 4
};

describe('AddToCartComponent', () => {
  let fixture: ComponentFixture<AddToCartComponent>;
  let component: AddToCartComponent;
  let keycloak: {
    authenticated: boolean;
    getUserId: ReturnType<typeof vi.fn>;
    hasRole: ReturnType<typeof vi.fn>;
  };
  let cartSession: {
    details: ReturnType<typeof signal<CartDetailResponse[]>>;
    load: ReturnType<typeof vi.fn>;
    addItem: ReturnType<typeof vi.fn>;
  };
  let router: { navigate: ReturnType<typeof vi.fn>; url: string };
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    keycloak = {
      authenticated: false,
      getUserId: vi.fn().mockReturnValue(undefined),
      hasRole: vi.fn().mockReturnValue(false)
    };
    cartSession = {
      details: signal<CartDetailResponse[]>([{
        idCartDetail: 'detail-1',
        idProduct: product.idProduct,
        productName: product.name,
        imageUrl: null,
        idProductVariant: variant.idProductVariant,
        size: variant.size,
        color: variant.color,
        barcode: null,
        availableStock: variant.stock,
        quantity: 2,
        unitPrice: 280,
        subtotal: 560
      }]),
      load: vi.fn().mockResolvedValue(undefined),
      addItem: vi.fn().mockResolvedValue(undefined)
    };
    router = { navigate: vi.fn().mockResolvedValue(true), url: '/catalogo' };
    addMessage = vi.fn();
    await TestBed.configureTestingModule({
      imports: [AddToCartComponent],
      providers: [
        { provide: KeycloakService, useValue: keycloak },
        { provide: CartSessionService, useValue: cartSession },
        { provide: Router, useValue: router },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AddToCartComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('product', product);
    fixture.componentRef.setInput('variants', [variant, soldOutVariant, blueVariant]);
    fixture.detectChanges();
    component.selectInlineSize(variant.idProductVariant);
  });

  it('renders the inline selector without the variant dialog', () => {
    expect(fixture.nativeElement.querySelector('.inline-add-to-cart')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('p-dialog')).toBeNull();
  });

  it('limits added quantity to remaining stock and updates the selection subtotal', () => {
    expect(component.availableToAdd()).toBe(1);
    expect(component.canAdd()).toBe(true);
    expect(component.selectedSubtotal()).toBe(280);

    component.increaseQuantity();

    expect(component.quantity()).toBe(1);
    expect(component.quantityError()).toBeNull();
    expect(component.selectedSubtotal()).toBe(280);
  });

  it('hides the full-cart stock message while keeping add disabled', () => {
    cartSession.details.set([{
      idCartDetail: 'detail-1',
      idProduct: product.idProduct,
      productName: product.name,
      imageUrl: null,
      idProductVariant: variant.idProductVariant,
      size: variant.size,
      color: variant.color,
      barcode: null,
      availableStock: variant.stock,
      quantity: 3,
      unitPrice: 280,
      subtotal: 840
    }]);
    fixture.detectChanges();

    expect(component.availableToAdd()).toBe(0);
    expect(component.quantityError()).toBeNull();
    expect(component.canAdd()).toBe(false);
    expect(fixture.nativeElement.textContent)
      .not.toContain('Ya tienes todo el stock disponible de esta variante en tu carrito.');
  });

  it('rejects fractional and non-positive quantities', () => {
    component.updateQuantity({ target: { value: '1.5' } } as unknown as Event);
    expect(component.canAdd()).toBe(false);
    expect(component.quantityError()).toBe('Ingresa una cantidad entera mayor que cero.');

    component.updateQuantity({ target: { value: '0' } } as unknown as Event);
    expect(component.canAdd()).toBe(false);
    expect(component.quantityError()).toBe('Ingresa una cantidad entera mayor que cero.');
  });

  it('filters sizes by color and disables variants with no stock', () => {
    expect(component.availableColors()).toEqual(['Blanco', 'Azul']);
    fixture.detectChanges();

    const colorHeading = fixture.nativeElement.querySelector('.inline-color-heading');
    expect(colorHeading?.textContent).toContain('Color');
    expect(colorHeading?.textContent).toContain('Blanco');

    component.selectInlineColor('Blanco');
    expect(component.sizeOptions().map((option) => option.label)).toEqual(['24', '25']);
    expect(component.sizeOptions()[1].variantId).toBeNull();

    component.selectInlineSize(variant.idProductVariant);
    expect(component.selectedVariant()).toEqual(variant);

    component.selectInlineColor('Azul');
    expect(component.selectedVariant()).toBeNull();
    expect(component.sizeOptions().map((option) => option.label)).toEqual(['26']);
  });

  it('keeps the selection valid when colors change and normalizes color swatches', () => {
    component.errorMessage.set('old error');
    component.selectInlineColor('Azul');
    expect(component.selectedColor()).toBe('Azul');
    expect(component.selectedVariantId()).toBeNull();
    expect(component.quantity()).toBe(1);
    expect(component.errorMessage()).toBeNull();

    component.selectInlineSize(null);
    expect(component.selectedVariantId()).toBeNull();
    component.selectInlineSize(blueVariant.idProductVariant);
    expect(component.selectedVariant()).toEqual(blueVariant);
    expect(component.colorSwatch('  AZÚL ')).toBe('#3465a4');
    expect(component.colorSwatch('unknown')).toBe('#b36a2b');
    expect(component.colorSwatch('blanco')).toBe('#f5f5f2');
    component.decreaseQuantity();
    expect(component.quantity()).toBe(1);

    fixture.componentRef.setInput('product', { ...product, salePrice: null });
    expect(component.selectedSubtotal()).toBeNull();
  });

  it('redirects unauthenticated users and blocks administrator accounts', async () => {
    await component.addToCart();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/catalogo' }
    });
    expect(cartSession.load).not.toHaveBeenCalled();

    keycloak.authenticated = true;
    keycloak.hasRole.mockImplementation((role: string) => role === 'ADMIN');
    await component.addToCart();
    expect(cartSession.addItem).not.toHaveBeenCalled();
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'warn' }));
  });

  it('loads the client cart before adding a selected variant and reports failures', async () => {
    keycloak.authenticated = true;
    keycloak.getUserId.mockReturnValue('client-1');
    keycloak.hasRole.mockImplementation((role: string) => role === 'CLIENTE');

    await component.addToCart();

    expect(cartSession.load).toHaveBeenCalledOnce();
    expect(cartSession.addItem).toHaveBeenCalledWith(variant.idProductVariant, 1);
    expect(component.cartLoaded()).toBe(true);
    expect(component.cartOwnerId()).toBe('client-1');
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));

    cartSession.addItem.mockRejectedValueOnce(new Error('add failed'));
    await component.addToCart();
    expect(component.errorMessage()).toContain('add failed');
    expect(component.saving()).toBe(false);
  });

  it('reports cart-load errors and rejects quantities beyond available stock', async () => {
    keycloak.authenticated = true;
    keycloak.getUserId.mockReturnValue('client-1');
    keycloak.hasRole.mockImplementation((role: string) => role === 'CLIENTE');
    cartSession.load.mockRejectedValueOnce(new Error('cart unavailable'));

    await component.addToCart();
    expect(component.errorMessage()).toContain('cart unavailable');
    expect(cartSession.addItem).not.toHaveBeenCalled();

    component.updateQuantity({ target: { value: '2' } } as unknown as Event);
    expect(component.canAdd()).toBe(false);
    expect(component.quantityError()).toContain('unidad(es) más');
  });
});

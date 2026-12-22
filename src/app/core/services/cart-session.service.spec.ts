import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { KeycloakService } from './keycloak.service';
import { CartSessionService } from './cart-session.service';
import { CartResponse } from '../models/cart.models';

const emptyCart: CartResponse = {
  idCart: 'cart-1',
  details: [],
  total: 0
};

describe('CartSessionService', () => {
  let service: CartSessionService;
  let httpTesting: HttpTestingController;
  let role = 'CLIENTE';
  const keycloak = {
    authenticated: true,
    getUserId: () => 'client-1',
    hasRole: (value: string) => role === value
  };

  beforeEach(() => {
    role = 'CLIENTE';
    TestBed.configureTestingModule({
      providers: [
        CartSessionService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: KeycloakService, useValue: keycloak }
      ]
    });
    service = TestBed.inject(CartSessionService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads the signed-in client cart from the backend and derives its count', async () => {
    const result = service.load();
    const request = httpTesting.expectOne('http://localhost:8080/api/cart/me');
    expect(request.request.method).toBe('GET');
    request.flush({
      ...emptyCart,
      details: [{
        idCartDetail: 'detail-1',
        idProduct: 'product-1',
        productName: 'Calzado',
        imageUrl: null,
        idProductVariant: 'variant-1',
        size: 38,
        color: 'Negro',
        barcode: null,
        availableStock: 4,
        quantity: 2,
        unitPrice: 25.5,
        subtotal: 51
      }],
      total: 51
    });

    await expect(result).resolves.toMatchObject({ idCart: 'cart-1', total: 51 });
    expect(service.itemCount()).toBe(2);
    expect(service.total()).toBe(51);
  });

  it('sends only variant and quantity when adding an item', async () => {
    const result = service.addItem('variant-1', 2);
    const request = httpTesting.expectOne('http://localhost:8080/api/cart/me/details');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ idProductVariant: 'variant-1', quantity: 2 });
    request.flush(emptyCart);

    await expect(result).resolves.toEqual(emptyCart);
  });

  it('updates and deletes details through the authenticated cart routes', async () => {
    const update = service.updateQuantity('detail-1', 3);
    const updateRequest = httpTesting.expectOne(
      'http://localhost:8080/api/cart/me/details/detail-1'
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({ quantity: 3 });
    updateRequest.flush(emptyCart);
    await expect(update).resolves.toEqual(emptyCart);

    const remove = service.removeItem('detail-1');
    const removeRequest = httpTesting.expectOne(
      'http://localhost:8080/api/cart/me/details/detail-1'
    );
    expect(removeRequest.request.method).toBe('DELETE');
    removeRequest.flush(emptyCart);
    await expect(remove).resolves.toEqual(emptyCart);
  });

  it('clears the server cart and rejects non-client sessions', async () => {
    const clear = service.clear();
    const request = httpTesting.expectOne('http://localhost:8080/api/cart/me/details');
    expect(request.request.method).toBe('DELETE');
    request.flush(emptyCart);
    await expect(clear).resolves.toEqual(emptyCart);

    role = 'ADMIN';
    await expect(service.load()).rejects.toThrow(
      'Inicia sesión con una cuenta CLIENTE para usar el carrito.'
    );
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProductVariant } from '../models/product-variant.models';
import { StockMovement } from '../models/stock-movement.models';
import { UserCreateRequest, UserReference } from '../models/user.models';
import { ProductVariantApiService } from './product-variant-api.service';
import { StockMovementApiService } from './stock-movement-api.service';
import { UserApiService } from './user-api.service';

const variant: ProductVariant = {
  idProductVariant: 'variant-123',
  idProduct: 'product-123',
  productName: 'Calzado',
  size: 38,
  color: 'Negro',
  barcode: 'BAR-123',
  stock: 7,
  status: 'Activo',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

const movement: StockMovement = {
  idStockMovement: 'movement-123',
  idProductVariant: variant.idProductVariant,
  productName: variant.productName,
  size: variant.size,
  color: variant.color,
  idUser: 'user-123',
  idOrder: null,
  movementType: 'ENTRY',
  quantity: 5,
  description: 'Recepción',
  movementDate: '2026-01-02T10:00:00Z',
  createdAt: '2026-01-02T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

const user: UserReference = {
  idUser: 'user-123',
  firstName: 'Usuario',
  surName: 'Prueba',
  email: 'usuario@example.test',
  role: 'ADMIN',
  status: 'ACTIVE',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

describe('ProductVariantApiService', () => {
  let service: ProductVariantApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ProductVariantApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ProductVariantApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists variants from the backend', async () => {
    const result = service.getVariants();
    httpTesting.expectOne('http://localhost:8080/api/product-variant').flush([variant]);
    await expect(result).resolves.toEqual([variant]);
  });

  it('loads a variant using its requested identifier', async () => {
    const result = service.getVariantById(variant.idProductVariant);
    httpTesting.expectOne('http://localhost:8080/api/product-variant/variant-123').flush(variant);
    await expect(result).resolves.toEqual(variant);
  });

  it('creates a variant using its real request fields', async () => {
    const result = service.createVariant({
      idProduct: variant.idProduct,
      size: 38,
      color: 'Negro',
      barcode: 'BAR-123'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/product-variant');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      idProduct: variant.idProduct,
      size: 38,
      color: 'Negro',
      barcode: 'BAR-123'
    });
    request.flush(variant);
    await expect(result).resolves.toEqual(variant);
  });

  it('updates a variant using its dynamic identifier', async () => {
    const result = service.updateVariant(variant.idProductVariant, {
      idProduct: variant.idProduct,
      size: 38,
      color: 'Negro',
      barcode: 'BAR-123'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/product-variant/variant-123');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      idProduct: variant.idProduct,
      size: 38,
      color: 'Negro',
      barcode: 'BAR-123'
    });
    request.flush(variant);
    await expect(result).resolves.toEqual(variant);
  });

  it('uses the soft-delete operation to deactivate a variant', async () => {
    const result = service.deactivateVariant(variant.idProductVariant);
    const request = httpTesting.expectOne('http://localhost:8080/api/product-variant/variant-123');
    expect(request.request.method).toBe('DELETE');
    request.flush('Variante desactivada correctamente');
    await expect(result).resolves.toBe('Variante desactivada correctamente');
  });
});

describe('StockMovementApiService', () => {
  let service: StockMovementApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [StockMovementApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(StockMovementApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists stock movements and accepts an empty history', async () => {
    const result = service.getMovements();
    httpTesting.expectOne('http://localhost:8080/api/stock-movement').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads a stock movement by dynamic identifier', async () => {
    const result = service.getMovementById(movement.idStockMovement);
    httpTesting.expectOne('http://localhost:8080/api/stock-movement/movement-123').flush(movement);
    await expect(result).resolves.toEqual(movement);
  });

  it('registers only fields accepted by the stock movement request', async () => {
    const result = service.createMovement({
      idProductVariant: movement.idProductVariant,
      idUser: user.idUser,
      movementType: 'ENTRY',
      quantity: 5,
      description: movement.description
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/stock-movement');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      idProductVariant: movement.idProductVariant,
      idUser: user.idUser,
      movementType: 'ENTRY',
      quantity: 5,
      description: movement.description
    });
    request.flush(movement);
    await expect(result).resolves.toEqual(movement);
  });
});

describe('UserApiService', () => {
  let service: UserApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [UserApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(UserApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads user accounts from the protected user endpoint', async () => {
    const result = service.getUsers();
    httpTesting.expectOne('http://localhost:8080/api/user').flush([user]);
    await expect(result).resolves.toEqual([user]);
  });

  it('searches users by name, role and status through backend filters', async () => {
    const result = service.searchUsers('usuario', 'ADMIN', 'ACTIVE');
    const request = httpTesting.expectOne((req) =>
      req.url === 'http://localhost:8080/api/user'
      && req.params.get('search') === 'usuario'
      && req.params.get('role') === 'ADMIN'
      && req.params.get('status') === 'ACTIVE'
    );
    request.flush([user]);
    await expect(result).resolves.toEqual([user]);
  });

  it('creates users without exposing credentials in the response type', async () => {
    const body: UserCreateRequest = {
      firstName: 'Nuevo',
      surName: 'Usuario',
      email: 'nuevo@example.test',
      password: 'secure-password-123',
      role: 'CLIENTE',
      status: 'ACTIVE'
    };
    const result = service.createUser(body);
    const request = httpTesting.expectOne('http://localhost:8080/api/user');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(user);
    await expect(result).resolves.toEqual(user);
  });

  it('updates account details without sending a password', async () => {
    const result = service.updateUser('user-123', {
      firstName: 'Actualizado',
      surName: 'Usuario',
      email: 'updated@example.test',
      role: 'ADMIN'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/user/user-123');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.password).toBeUndefined();
    request.flush(user);
    await expect(result).resolves.toEqual(user);
  });

  it('changes account status through the dedicated endpoint', async () => {
    const result = service.updateUserStatus('user-123', 'INACTIVE');
    const request = httpTesting.expectOne('http://localhost:8080/api/user/user-123/status');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'INACTIVE' });
    request.flush({ ...user, status: 'INACTIVE' });
    await expect(result).resolves.toEqual({ ...user, status: 'INACTIVE' });
  });
});

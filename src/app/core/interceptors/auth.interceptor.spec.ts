import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { vi } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { KeycloakService } from '../services/keycloak.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  const updateToken = vi.fn().mockResolvedValue('interceptor-test-token');

  beforeEach(() => {
    updateToken.mockClear();
    updateToken.mockResolvedValue('interceptor-test-token');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { url: '/catalogo', navigateByUrl: vi.fn() } },
        {
          provide: KeycloakService,
          useValue: { authenticated: true, updateToken }
        },
        MessageService
      ]
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('attaches the bearer token only to backend API requests', async () => {
    http.get('http://localhost:8080/api/product').subscribe();
    http.get('https://cdn.example.test/shoe.svg').subscribe();
    http.post('http://localhost:8080/api/auth/login', {}).subscribe();
    await Promise.resolve();

    const productRequest = httpTesting.expectOne('http://localhost:8080/api/product');
    const externalRequest = httpTesting.expectOne('https://cdn.example.test/shoe.svg');
    const loginRequest = httpTesting.expectOne('http://localhost:8080/api/auth/login');
    expect(productRequest.request.headers.get('Authorization')).toBe('Bearer interceptor-test-token');
    expect(externalRequest.request.headers.has('Authorization')).toBe(false);
    expect(loginRequest.request.headers.has('Authorization')).toBe(false);

    productRequest.flush([]);
    externalRequest.flush({});
    loginRequest.flush({});
  });

  it('notifies the user on 401 and 403 for protected operations', async () => {
    const messageService = TestBed.inject(MessageService);
    const addMessage = vi.spyOn(messageService, 'add');

    http.get('http://localhost:8080/api/cart/me').subscribe({ error: () => undefined });
    await Promise.resolve();
    httpTesting.expectOne('http://localhost:8080/api/cart/me').flush(null, {
      status: 401,
      statusText: 'Unauthorized'
    });
    http.get('http://localhost:8080/api/user').subscribe({ error: () => undefined });
    await Promise.resolve();
    httpTesting.expectOne('http://localhost:8080/api/user').flush(null, {
      status: 403,
      statusText: 'Forbidden'
    });
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({
      severity: 'warn',
      summary: 'Acceso denegado'
    }));
  });

  it('leaves client payment and receipt errors to their page-level messages', async () => {
    const messageService = TestBed.inject(MessageService);
    const addMessage = vi.spyOn(messageService, 'add');

    http.post('http://localhost:8080/api/payment/me/orders/order-1/simulate', {}).subscribe({
      error: () => undefined
    });
    await Promise.resolve();
    httpTesting.expectOne('http://localhost:8080/api/payment/me/orders/order-1/simulate')
      .flush(null, { status: 403, statusText: 'Forbidden' });

    http.post('http://localhost:8080/api/receipt/me', {}).subscribe({ error: () => undefined });
    await Promise.resolve();
    httpTesting.expectOne('http://localhost:8080/api/receipt/me')
      .flush(null, { status: 403, statusText: 'Forbidden' });

    expect(addMessage).not.toHaveBeenCalledWith(expect.objectContaining({
      summary: 'Acceso denegado'
    }));
  });

  it('does not redirect a public catalog request when it returns 401', async () => {
    http.get('http://localhost:8080/api/product').subscribe({ error: () => undefined });
    await Promise.resolve();
    httpTesting.expectOne('http://localhost:8080/api/product').flush(null, {
      status: 401,
      statusText: 'Unauthorized'
    });
  });

  it('treats the admin product list as protected when its session expires', async () => {
    http.get('http://localhost:8080/api/product/admin').subscribe({ error: () => undefined });
    await Promise.resolve();
    const request = httpTesting.expectOne('http://localhost:8080/api/product/admin');
    expect(request.request.headers.get('Authorization')).toBe('Bearer interceptor-test-token');

    request.flush(null, { status: 401, statusText: 'Unauthorized' });
  });
});

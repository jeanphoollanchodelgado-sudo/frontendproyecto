import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Customer } from '../models/customer.models';
import { CustomerApiService } from './customer-api.service';

const customer: Customer = {
  idCustomer: 'customer-123',
  idUser: 'user-123',
  firstName: 'Cliente',
  surName: 'Prueba',
  email: 'cliente@example.test',
  documentType: 'DNI',
  documentNumber: '12345678',
  businessName: null,
  phone: '5551234',
  address: 'Dirección de prueba',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

describe('CustomerApiService', () => {
  let service: CustomerApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CustomerApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CustomerApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists customers and accepts an empty list', async () => {
    const result = service.getCustomers();
    httpTesting.expectOne('http://localhost:8080/api/customer').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads one customer using the requested ID', async () => {
    const result = service.getCustomerById(customer.idCustomer);
    httpTesting.expectOne('http://localhost:8080/api/customer/customer-123').flush(customer);
    await expect(result).resolves.toEqual(customer);
  });

  it('propagates a not-found response', async () => {
    const result = service.getCustomerById('missing-customer');
    httpTesting.expectOne('http://localhost:8080/api/customer/missing-customer')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await expect(result).rejects.toBeTruthy();
  });

  it('creates a customer with the fields in CustomerRequest', async () => {
    const result = service.createCustomer({
      idUser: 'user-123',
      documentType: 'DNI',
      documentNumber: '12345678',
      businessName: null,
      phone: '5551234',
      address: 'Dirección de prueba'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/customer');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      idUser: 'user-123',
      documentType: 'DNI',
      documentNumber: '12345678',
      phone: '5551234',
      address: 'Dirección de prueba'
    });
    request.flush(customer);
    await expect(result).resolves.toEqual(customer);
  });

  it('updates a customer at the dynamic ID endpoint', async () => {
    const result = service.updateCustomer(customer.idCustomer, {
      idUser: 'user-123',
      documentType: 'DNI',
      documentNumber: '12345678',
      businessName: 'Razón social',
      phone: '5551234',
      address: 'Dirección de prueba'
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/customer/customer-123');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      idUser: 'user-123',
      documentType: 'DNI',
      documentNumber: '12345678',
      businessName: 'Razón social',
      phone: '5551234',
      address: 'Dirección de prueba'
    });
    request.flush(customer);
    await expect(result).resolves.toEqual(customer);
  });

  it('deletes a customer through the no-content endpoint', async () => {
    const result = service.deleteCustomer(customer.idCustomer);
    const request = httpTesting.expectOne('http://localhost:8080/api/customer/customer-123');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    await expect(result).resolves.toBeUndefined();
  });
});

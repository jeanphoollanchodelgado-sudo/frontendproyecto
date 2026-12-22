import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Brand } from '../models/brand.models';
import { Category } from '../models/category.models';
import { BrandApiService } from './brand-api.service';
import { CategoryApiService } from './category-api.service';

const brand: Brand = {
  idBrand: 'brand-123',
  name: 'Marca de prueba',
  description: 'Descripción',
  logoUrl: 'https://example.test/brand.svg',
  status: 'ACTIVE',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

const category: Category = {
  idCategory: 'category-123',
  name: 'Categoría de prueba',
  description: 'Descripción',
  status: 'ACTIVE',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

describe('BrandApiService', () => {
  let service: BrandApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [BrandApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(BrandApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists brands and accepts an empty list', async () => {
    const result = service.getBrands();
    httpTesting.expectOne('http://localhost:8080/api/brand').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads one brand using its requested identifier', async () => {
    const result = service.getBrandById(brand.idBrand);
    httpTesting.expectOne('http://localhost:8080/api/brand/brand-123').flush(brand);
    await expect(result).resolves.toEqual(brand);
  });

  it('propagates a not-found response for a missing brand', async () => {
    const result = service.getBrandById('missing-brand');
    httpTesting.expectOne('http://localhost:8080/api/brand/missing-brand')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await expect(result).rejects.toBeTruthy();
  });

  it('creates a brand with the backend request shape', async () => {
    const result = service.createBrand({
      name: brand.name,
      description: brand.description,
      logoUrl: brand.logoUrl
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/brand');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: brand.name,
      description: brand.description,
      logoUrl: brand.logoUrl
    });
    request.flush(brand);
    await expect(result).resolves.toEqual(brand);
  });

  it('updates a brand using its requested identifier', async () => {
    const result = service.updateBrand(brand.idBrand, {
      name: brand.name,
      description: brand.description,
      logoUrl: brand.logoUrl
    });
    const request = httpTesting.expectOne('http://localhost:8080/api/brand/brand-123');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.logoUrl).toBe(brand.logoUrl);
    request.flush(brand);
    await expect(result).resolves.toEqual(brand);
  });

  it('deletes a brand through the no-content endpoint', async () => {
    const result = service.deleteBrand(brand.idBrand);
    const request = httpTesting.expectOne('http://localhost:8080/api/brand/brand-123');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    await expect(result).resolves.toBeUndefined();
  });
});

describe('CategoryApiService', () => {
  let service: CategoryApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CategoryApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CategoryApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists categories and accepts an empty list', async () => {
    const result = service.getCategories();
    httpTesting.expectOne('http://localhost:8080/api/category').flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('loads one category using its requested identifier', async () => {
    const result = service.getCategoryById(category.idCategory);
    httpTesting.expectOne('http://localhost:8080/api/category/category-123').flush(category);
    await expect(result).resolves.toEqual(category);
  });

  it('propagates a not-found response for a missing category', async () => {
    const result = service.getCategoryById('missing-category');
    httpTesting.expectOne('http://localhost:8080/api/category/missing-category')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await expect(result).rejects.toBeTruthy();
  });

  it('creates a category with the backend request shape', async () => {
    const result = service.createCategory({ name: category.name, description: category.description });
    const request = httpTesting.expectOne('http://localhost:8080/api/category');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: category.name, description: category.description });
    request.flush(category);
    await expect(result).resolves.toEqual(category);
  });

  it('updates a category using its requested identifier', async () => {
    const result = service.updateCategory(category.idCategory, { name: category.name, description: category.description });
    const request = httpTesting.expectOne('http://localhost:8080/api/category/category-123');
    expect(request.request.method).toBe('PUT');
    request.flush(category);
    await expect(result).resolves.toEqual(category);
  });

  it('deletes a category through the no-content endpoint', async () => {
    const result = service.deleteCategory(category.idCategory);
    const request = httpTesting.expectOne('http://localhost:8080/api/category/category-123');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    await expect(result).resolves.toBeUndefined();
  });
});

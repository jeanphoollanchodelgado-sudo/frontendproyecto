import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProductApiService } from './product-api.service';
import { Product, ProductUpsertRequest } from '../models/product.models';

const product: Product = {
  idProduct: 'product-123',
  name: 'Calzado de muestra',
  description: 'Respuesta de prueba',
  purchasePrice: 40,
  salePrice: 65,
  imageUrl: null,
  status: 'ACTIVE',
  parentBrand: { idBrand: 'brand-1', name: 'Marca' },
  parentCategory: { idCategory: 'category-1', name: 'Categoría' }
};

describe('ProductApiService', () => {
  let service: ProductApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductApiService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ProductApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads the product list from the configured backend URL', async () => {
    const result = service.getProducts();
    httpTesting.expectOne('http://localhost:8080/api/product').flush([product]);

    await expect(result).resolves.toEqual([product]);
  });

  it('searches the catalog through the backend Criteria endpoint', async () => {
    const searchResult = {
      items: [product],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1
    };
    const result = service.searchCatalog({ name: ' bota ', page: 0, size: 20 });
    const request = httpTesting.expectOne(
      'http://localhost:8080/api/product/search?name=%20bota%20&page=0&size=20'
    );

    expect(request.request.method).toBe('GET');
    request.flush(searchResult);

    await expect(result).resolves.toEqual(searchResult);
  });

  it('loads complete product data from the admin-only endpoint', async () => {
    const result = service.getAdminProducts();
    httpTesting.expectOne('http://localhost:8080/api/product/admin').flush([product]);

    await expect(result).resolves.toEqual([product]);
  });

  it('uses the requested product identifier in the detail URL', async () => {
    const result = service.getProductById(product.idProduct);
    httpTesting.expectOne('http://localhost:8080/api/product/product-123').flush(product);

    await expect(result).resolves.toEqual(product);
  });

  it('sends the backend request fields when creating a product', async () => {
    const request: ProductUpsertRequest = {
      name: product.name,
      description: product.description,
      purchasePrice: 40,
      salePrice: 65,
      imageUrl: null,
      idCategory: 'category-1',
      idBrand: 'brand-1'
    };
    const result = service.createProduct(request);
    const httpRequest = httpTesting.expectOne('http://localhost:8080/api/product');

    expect(httpRequest.request.method).toBe('POST');
    expect(httpRequest.request.body).toEqual({
      name: request.name,
      description: request.description,
      purchasePrice: request.purchasePrice,
      salePrice: request.salePrice,
      idCategory: request.idCategory,
      idBrand: request.idBrand
    });
    httpRequest.flush(product);

    await expect(result).resolves.toEqual(product);
  });

  it('updates a product using its dynamic identifier', async () => {
    const request: ProductUpsertRequest = {
      name: product.name,
      description: product.description,
      purchasePrice: 40,
      salePrice: 65,
      imageUrl: null,
      idCategory: 'category-1',
      idBrand: 'brand-1'
    };
    const result = service.updateProduct(product.idProduct, request);
    const httpRequest = httpTesting.expectOne('http://localhost:8080/api/product/product-123');

    expect(httpRequest.request.method).toBe('PUT');
    httpRequest.flush(product);

    await expect(result).resolves.toEqual(product);
  });

  it('deletes a product through the backend no-content endpoint', async () => {
    const result = service.deleteProduct(product.idProduct);
    const httpRequest = httpTesting.expectOne('http://localhost:8080/api/product/product-123');

    expect(httpRequest.request.method).toBe('DELETE');
    httpRequest.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeUndefined();
  });
});

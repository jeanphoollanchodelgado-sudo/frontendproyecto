import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api } from '../../api/api';
import { ApiConfiguration } from '../../api/api-configuration';
import { apiproductdelete } from '../../api/fn/product/apiproductdelete';
import { apiproductgetall } from '../../api/fn/product/apiproductgetall';
import { apiproductgetbyid } from '../../api/fn/product/apiproductgetbyid';
import { apiproductinsert } from '../../api/fn/product/apiproductinsert';
import { apiproductupdate } from '../../api/fn/product/apiproductupdate';
import {
  Product,
  ProductSearchRequest,
  ProductSearchResult,
  ProductUpsertRequest
} from '../models/product.models';

@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly api = inject(Api);
  private readonly http = inject(HttpClient);
  private readonly apiConfiguration = inject(ApiConfiguration);

  async getProducts(): Promise<Product[]> {
    const products = await this.api.invoke(apiproductgetall);
    if (!Array.isArray(products)) {
      throw new Error('El backend no devolvió una lista de productos válida.');
    }
    return products;
  }

  async searchCatalog(request: ProductSearchRequest = {}): Promise<ProductSearchResult> {
    const params: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(request)) {
      if (value !== undefined && value !== null && value !== '') {
        params[key] = value;
      }
    }

    const result = await firstValueFrom(
      this.http.get<ProductSearchResult>(
        `${this.apiConfiguration.rootUrl}/api/product/search`,
        { params }
      )
    );
    if (
      !result
      || !Array.isArray(result.items)
      || !Number.isInteger(result.page)
      || !Number.isInteger(result.size)
      || !Number.isFinite(result.totalElements)
      || !Number.isInteger(result.totalPages)
    ) {
      throw new Error('El backend devolvió una respuesta de búsqueda de productos inválida.');
    }
    return result;
  }

  async getAdminProducts(): Promise<Product[]> {
    const products = await firstValueFrom(
      this.http.get<Product[]>(`${this.apiConfiguration.rootUrl}/api/product/admin`)
    );
    if (!Array.isArray(products)) {
      throw new Error('El backend no devolvió una lista administrativa de productos válida.');
    }
    return products;
  }

  async getProductById(id: string): Promise<Product> {
    const product = await this.api.invoke(apiproductgetbyid, { id });
    if (!product || typeof product.idProduct !== 'string') {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el producto.');
    }
    return product;
  }

  async createProduct(request: ProductUpsertRequest): Promise<Product> {
    const product = await this.api.invoke(apiproductinsert, { body: this.toApiRequest(request) });
    return this.requireProductResponse(product);
  }

  async updateProduct(id: string, request: ProductUpsertRequest): Promise<Product> {
    const product = await this.api.invoke(apiproductupdate, { id, body: this.toApiRequest(request) });
    return this.requireProductResponse(product);
  }

  async deleteProduct(id: string): Promise<void> {
    await this.api.invoke(apiproductdelete, { id });
  }

  private toApiRequest(request: ProductUpsertRequest) {
    return {
      name: request.name,
      description: request.description ?? undefined,
      purchasePrice: request.purchasePrice,
      salePrice: request.salePrice,
      imageUrl: request.imageUrl ?? undefined,
      idCategory: request.idCategory,
      idBrand: request.idBrand
    };
  }

  private requireProductResponse(product: Product): Product {
    if (!product || typeof product.idProduct !== 'string') {
      throw new Error('El backend guardó la solicitud, pero no devolvió el producto esperado.');
    }
    return product;
  }
}

import { Injectable, inject } from '@angular/core';
import { Api } from '../../api/api';
import { apiproductvariantactivate } from '../../api/fn/product-variant/apiproductvariantactivate';
import { apiproductvariantdelete } from '../../api/fn/product-variant/apiproductvariantdelete';
import { apiproductvariantgetall } from '../../api/fn/product-variant/apiproductvariantgetall';
import { apiproductvariantgetbyid } from '../../api/fn/product-variant/apiproductvariantgetbyid';
import { apiproductvariantinsert } from '../../api/fn/product-variant/apiproductvariantinsert';
import { apiproductvariantupdate } from '../../api/fn/product-variant/apiproductvariantupdate';
import { ProductVariant, ProductVariantUpsertRequest } from '../models/product-variant.models';

@Injectable({ providedIn: 'root' })
export class ProductVariantApiService {
  private readonly api = inject(Api);

  async getVariants(): Promise<ProductVariant[]> {
    const variants = await this.api.invoke(apiproductvariantgetall);
    if (!Array.isArray(variants) || !variants.every((variant) =>
      variant && typeof variant.idProductVariant === 'string' &&
      typeof variant.idProduct === 'string' && typeof variant.productName === 'string'
    )) {
      throw new Error('El backend no devolvió una lista de variantes válida.');
    }
    return variants;
  }

  async getVariantById(id: string): Promise<ProductVariant> {
    return this.requireVariant(await this.api.invoke(apiproductvariantgetbyid, { id }));
  }

  async createVariant(request: ProductVariantUpsertRequest): Promise<ProductVariant> {
    return this.requireVariant(await this.api.invoke(apiproductvariantinsert, {
      body: this.toApiRequest(request)
    }));
  }

  async updateVariant(id: string, request: ProductVariantUpsertRequest): Promise<ProductVariant> {
    return this.requireVariant(await this.api.invoke(apiproductvariantupdate, {
      id,
      body: this.toApiRequest(request)
    }));
  }

  async deactivateVariant(id: string): Promise<string> {
    const result = await this.api.invoke(apiproductvariantdelete, { id });
    if (typeof result !== 'string' || result.length === 0) {
      throw new Error('El backend no confirmó la desactivación de la variante.');
    }
    return result;
  }

  async activateVariant(id: string): Promise<ProductVariant> {
    return this.requireVariant(await this.api.invoke(apiproductvariantactivate, { id }));
  }

  private toApiRequest(request: ProductVariantUpsertRequest) {
    return {
      idProduct: request.idProduct,
      size: request.size,
      color: request.color,
      barcode: request.barcode ?? undefined
    };
  }

  private requireVariant(variant: ProductVariant): ProductVariant {
    if (
      !variant ||
      typeof variant.idProductVariant !== 'string' ||
      typeof variant.idProduct !== 'string' ||
      typeof variant.productName !== 'string'
    ) {
      throw new Error('El backend devolvió una respuesta vacía o inválida para la variante.');
    }
    return variant;
  }
}

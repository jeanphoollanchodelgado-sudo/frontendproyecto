import { Injectable, inject } from '@angular/core';
import { Api } from '../../api/api';
import { apibranddelete } from '../../api/fn/brand/apibranddelete';
import { apibrandgetall } from '../../api/fn/brand/apibrandgetall';
import { apibrandgetbyid } from '../../api/fn/brand/apibrandgetbyid';
import { apibrandinsert } from '../../api/fn/brand/apibrandinsert';
import { apibrandupdate } from '../../api/fn/brand/apibrandupdate';
import { Brand, BrandUpsertRequest } from '../models/brand.models';

@Injectable({ providedIn: 'root' })
export class BrandApiService {
  private readonly api = inject(Api);

  async getBrands(): Promise<Brand[]> {
    const brands = await this.api.invoke(apibrandgetall);
    if (!Array.isArray(brands) || !brands.every((brand) =>
      brand && typeof brand.idBrand === 'string' && typeof brand.name === 'string'
    )) {
      throw new Error('El backend no devolvió una lista de marcas válida.');
    }
    return brands;
  }

  async getBrandById(id: string): Promise<Brand> {
    return this.requireBrand(await this.api.invoke(apibrandgetbyid, { id }));
  }

  async createBrand(request: BrandUpsertRequest): Promise<Brand> {
    return this.requireBrand(await this.api.invoke(apibrandinsert, {
      body: this.toApiRequest(request)
    }));
  }

  async updateBrand(id: string, request: BrandUpsertRequest): Promise<Brand> {
    return this.requireBrand(await this.api.invoke(apibrandupdate, {
      id,
      body: this.toApiRequest(request)
    }));
  }

  async deleteBrand(id: string): Promise<void> {
    await this.api.invoke(apibranddelete, { id });
  }

  private toApiRequest(request: BrandUpsertRequest) {
    return {
      name: request.name,
      description: request.description ?? undefined,
      logoUrl: request.logoUrl ?? undefined
    };
  }

  private requireBrand(brand: Brand): Brand {
    if (!brand || typeof brand.idBrand !== 'string' || typeof brand.name !== 'string') {
      throw new Error('El backend devolvió una respuesta vacía o inválida para la marca.');
    }
    return brand;
  }
}

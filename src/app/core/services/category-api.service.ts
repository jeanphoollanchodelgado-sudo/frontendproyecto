import { Injectable, inject } from '@angular/core';
import { Api } from '../../api/api';
import { apicategorydelete } from '../../api/fn/category/apicategorydelete';
import { apicategorygetall } from '../../api/fn/category/apicategorygetall';
import { apicategorygetbyid } from '../../api/fn/category/apicategorygetbyid';
import { apicategoryinsert } from '../../api/fn/category/apicategoryinsert';
import { apicategoryupdate } from '../../api/fn/category/apicategoryupdate';
import { Category, CategoryUpsertRequest } from '../models/category.models';

@Injectable({ providedIn: 'root' })
export class CategoryApiService {
  private readonly api = inject(Api);

  async getCategories(): Promise<Category[]> {
    const categories = await this.api.invoke(apicategorygetall);
    if (!Array.isArray(categories) || !categories.every((category) =>
      category && typeof category.idCategory === 'string' && typeof category.name === 'string'
    )) {
      throw new Error('El backend no devolvió una lista de categorías válida.');
    }
    return categories;
  }

  async getCategoryById(id: string): Promise<Category> {
    return this.requireCategory(await this.api.invoke(apicategorygetbyid, { id }));
  }

  async createCategory(request: CategoryUpsertRequest): Promise<Category> {
    return this.requireCategory(await this.api.invoke(apicategoryinsert, {
      body: this.toApiRequest(request)
    }));
  }

  async updateCategory(id: string, request: CategoryUpsertRequest): Promise<Category> {
    return this.requireCategory(await this.api.invoke(apicategoryupdate, {
      id,
      body: this.toApiRequest(request)
    }));
  }

  async deleteCategory(id: string): Promise<void> {
    await this.api.invoke(apicategorydelete, { id });
  }

  private toApiRequest(request: CategoryUpsertRequest) {
    return {
      name: request.name,
      description: request.description ?? undefined
    };
  }

  private requireCategory(category: Category): Category {
    if (!category || typeof category.idCategory !== 'string' || typeof category.name !== 'string') {
      throw new Error('El backend devolvió una respuesta vacía o inválida para la categoría.');
    }
    return category;
  }
}
